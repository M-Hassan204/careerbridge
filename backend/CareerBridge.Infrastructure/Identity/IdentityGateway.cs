using CareerBridge.Application.Abstractions;
using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace CareerBridge.Infrastructure.Identity;

public sealed class IdentityGateway(
    UserManager<ApplicationUser> users,
    SignInManager<ApplicationUser> signIn,
    IHttpContextAccessor httpContext) : IIdentityGateway
{
    public async Task<UserDto> CreateAsync(string email, string password, string firstName, string lastName, string role, CancellationToken ct)
    {
        if (!CareerRoles.All.Contains(role, StringComparer.Ordinal)) throw AppException.BadRequest("invalid_role", "نوع الحساب غير متاح.");
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(), Email = email, UserName = email, FirstName = firstName, LastName = lastName,
            CreatedAt = DateTimeOffset.UtcNow, LockoutEnabled = true
        };
        var result = await users.CreateAsync(user, password);
        if (!result.Succeeded)
        {
            if (result.Errors.Any(x => x.Code is "DuplicateEmail" or "DuplicateUserName"))
                throw AppException.Conflict("email_in_use", "هذا البريد الإلكتروني مستخدم بالفعل.");
            var message = string.Join(" ", result.Errors.Select(x => x.Description));
            throw AppException.BadRequest("invalid_account", message);
        }
        var roleResult = await users.AddToRoleAsync(user, role);
        if (!roleResult.Succeeded)
        {
            await users.DeleteAsync(user);
            throw new InvalidOperationException("Could not assign the configured account role.");
        }
        return await MapAsync(user);
    }

    public async Task<UserDto?> SignInAsync(string email, string password, CancellationToken ct)
    {
        var user = await users.FindByEmailAsync(email);
        if (user is null || user.IsSuspended) return null;
        var result = await signIn.PasswordSignInAsync(user, password, isPersistent: false, lockoutOnFailure: true);
        return result.Succeeded ? await MapAsync(user) : null;
    }

    public async Task<UserDto?> GetCurrentAsync(CancellationToken ct)
    {
        var principal = httpContext.HttpContext?.User;
        var user = principal?.Identity?.IsAuthenticated == true ? await users.GetUserAsync(principal) : null;
        return user is null ? null : await MapAsync(user);
    }

    public async Task<AccountDetailsDto> GetAccountAsync(Guid userId, CancellationToken ct)
    {
        var user = await users.FindByIdAsync(userId.ToString()) ?? throw AppException.NotFound();
        return MapAccount(user);
    }

    public async Task<AccountDetailsDto> UpdateAccountAsync(Guid userId, UpdateAccountRequest request, CancellationToken ct)
    {
        var user = await users.FindByIdAsync(userId.ToString()) ?? throw AppException.NotFound();
        var firstName = ValidateAccountName(request.FirstName);
        var lastName = ValidateAccountName(request.LastName);
        var phoneNumber = ValidatePhoneNumber(request.PhoneNumber);
        if (string.IsNullOrWhiteSpace(request.CurrentPassword) || !await users.CheckPasswordAsync(user, request.CurrentPassword))
            throw AppException.BadRequest("invalid_current_password", "كلمة المرور الحالية غير صحيحة.");

        user.FirstName = firstName;
        user.LastName = lastName;
        user.PhoneNumber = phoneNumber;
        var result = await users.UpdateAsync(user);
        if (!result.Succeeded)
            throw AppException.BadRequest("account_update_failed", string.Join(" ", result.Errors.Select(error => error.Description)));
        return MapAccount(user);
    }

    public async Task ChangePasswordAsync(Guid userId, ChangePasswordRequest request, CancellationToken ct)
    {
        var user = await users.FindByIdAsync(userId.ToString()) ?? throw AppException.NotFound();
        if (string.IsNullOrWhiteSpace(request.NewPassword) || request.NewPassword != request.ConfirmNewPassword)
            throw AppException.BadRequest("password_confirmation_mismatch", "كلمتا المرور الجديدتان غير متطابقتين.");
        if (string.IsNullOrWhiteSpace(request.CurrentPassword))
            throw AppException.BadRequest("invalid_current_password", "أدخل كلمة المرور الحالية.");

        var result = await users.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
        if (!result.Succeeded)
        {
            if (result.Errors.Any(error => error.Code == "PasswordMismatch"))
                throw AppException.BadRequest("invalid_current_password", "كلمة المرور الحالية غير صحيحة.");
            throw AppException.BadRequest("invalid_new_password", string.Join(" ", result.Errors.Select(error => error.Description)));
        }

        await signIn.RefreshSignInAsync(user);
    }

    public async Task<UserDto?> GetByIdAsync(Guid userId, CancellationToken ct)
    {
        var user = await users.FindByIdAsync(userId.ToString());
        return user is null ? null : await MapAsync(user);
    }

    public async Task<IReadOnlyList<UserDto>> GetByIdsAsync(IReadOnlyCollection<Guid> userIds, CancellationToken ct)
    {
        if (userIds.Count == 0) return [];
        var requested = userIds.ToHashSet();
        var results = new List<UserDto>(requested.Count);
        foreach (var user in await users.Users.Where(x => requested.Contains(x.Id)).ToListAsync(ct)) results.Add(await MapAsync(user));
        return results;
    }

    public Task SignOutAsync(CancellationToken ct) => signIn.SignOutAsync();

    public async Task SetSuspendedAsync(Guid userId, bool suspended, CancellationToken ct)
    {
        var user = await users.FindByIdAsync(userId.ToString()) ?? throw AppException.NotFound();
        user.IsSuspended = suspended;
        user.LockoutEnd = suspended ? DateTimeOffset.MaxValue : null;
        var result = await users.UpdateAsync(user);
        if (!result.Succeeded) throw new InvalidOperationException("Could not update the account status.");
        await users.UpdateSecurityStampAsync(user);
    }

    public async Task<PageResult<UserSummaryDto>> GetUsersAsync(string? search, int page, int pageSize, CancellationToken ct)
    {
        (page, pageSize) = PageRequest.Normalize(page, pageSize);
        var query = users.Users.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
        {
            if (search.Length > 100) throw AppException.BadRequest("invalid_search", "نص البحث طويل أكثر من اللازم.");
            var term = search.Trim();
            query = query.Where(x => x.NormalizedEmail!.Contains(term.ToUpper()) || x.FirstName.Contains(term) || x.LastName.Contains(term));
        }
        var total = await query.CountAsync(ct);
        var people = await query.OrderBy(x => x.LastName).ThenBy(x => x.FirstName).ThenBy(x => x.Id)
            .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        var rows = new List<UserSummaryDto>(people.Count);
        foreach (var person in people)
            rows.Add(new UserSummaryDto(person.Id, person.Email ?? string.Empty, person.FirstName, person.LastName,
                person.IsSuspended, (await users.GetRolesAsync(person)).ToArray()));
        return new PageResult<UserSummaryDto>(rows, page, pageSize, total);
    }

    private async Task<UserDto> MapAsync(ApplicationUser user) => new(user.Id, user.Email ?? string.Empty, user.FirstName, user.LastName,
        (await users.GetRolesAsync(user)).ToArray(), user.IsSuspended, user.PhoneNumber);

    private static AccountDetailsDto MapAccount(ApplicationUser user) =>
        new(user.Id, user.Email ?? string.Empty, user.FirstName, user.LastName, user.PhoneNumber);

    private static string ValidateAccountName(string value) =>
        !string.IsNullOrWhiteSpace(value) && value.Trim().Length <= 80
            ? value.Trim()
            : throw AppException.BadRequest("invalid_name", "الاسم مطلوب ويجب ألا يتجاوز 80 حرفًا.");

    private static string? ValidatePhoneNumber(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var phone = value.Trim();
        var digits = phone.Count(character => character is >= '0' and <= '9');
        if (phone.Length > 32 || digits is < 7 or > 15 || phone.Any(character => !(character is >= '0' and <= '9') && !"+ ()-".Contains(character)))
            throw AppException.BadRequest("invalid_phone_number", "أدخل رقم هاتف صحيحًا من 7 إلى 15 رقمًا.");
        return phone;
    }
}
