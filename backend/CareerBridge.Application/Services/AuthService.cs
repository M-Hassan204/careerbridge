using CareerBridge.Application.Abstractions;
using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Domain.Accounts;
using CareerBridge.Domain.Companies;

namespace CareerBridge.Application.Services;

public sealed class AuthService(IApplicationDbContext db, IIdentityGateway identity)
{
    public async Task<UserDto> RegisterJobSeekerAsync(RegisterJobSeekerRequest request, CancellationToken ct)
    {
        ValidateName(request.FirstName); ValidateName(request.LastName); ValidateEmail(request.Email);
        var user = await identity.CreateAsync(request.Email.Trim(), request.Password, request.FirstName.Trim(), request.LastName.Trim(), CareerRoles.JobSeeker, ct);
        db.JobSeekerProfiles.Add(new JobSeekerProfile(user.Id, DateTimeOffset.UtcNow, request.Gender));
        await db.SaveChangesAsync(ct);
        return user;
    }

    public async Task<UserDto> RegisterRecruiterAsync(RegisterRecruiterRequest request, CancellationToken ct)
    {
        ValidateName(request.FirstName); ValidateName(request.LastName); ValidateEmail(request.Email);
        var user = await identity.CreateAsync(request.Email.Trim(), request.Password, request.FirstName.Trim(), request.LastName.Trim(), CareerRoles.Recruiter, ct);
        db.Companies.Add(new Company(user.Id, request.CompanyName, request.CompanyLocation, request.Industry,
            request.CompanyDescription, request.WebsiteUrl, DateTimeOffset.UtcNow, request.ContactPhone));
        await db.SaveChangesAsync(ct);
        return user;
    }

    public async Task<UserDto> LoginAsync(LoginRequest request, CancellationToken ct) =>
        await identity.SignInAsync(request.Email.Trim(), request.Password, ct) ?? throw AppException.Unauthorized("البريد الإلكتروني أو كلمة المرور غير صحيحة.");

    public async Task<UserDto> CurrentAsync(CancellationToken ct) =>
        await identity.GetCurrentAsync(ct) ?? throw AppException.Unauthorized();

    public Task<AccountDetailsDto> AccountAsync(Guid userId, CancellationToken ct) => identity.GetAccountAsync(userId, ct);

    public Task<AccountDetailsDto> UpdateAccountAsync(Guid userId, UpdateAccountRequest request, CancellationToken ct) =>
        identity.UpdateAccountAsync(userId, request, ct);

    public Task ChangePasswordAsync(Guid userId, ChangePasswordRequest request, CancellationToken ct) =>
        identity.ChangePasswordAsync(userId, request, ct);

    public Task LogoutAsync(CancellationToken ct) => identity.SignOutAsync(ct);

    private static void ValidateName(string value)
    {
        if (string.IsNullOrWhiteSpace(value) || value.Trim().Length > 80)
            throw AppException.BadRequest("invalid_name", "الاسم مطلوب ويجب ألا يتجاوز 80 حرفًا.");
    }

    private static void ValidateEmail(string value)
    {
        if (string.IsNullOrWhiteSpace(value) || value.Length > 254 || !value.Contains('@', StringComparison.Ordinal))
            throw AppException.BadRequest("invalid_email", "أدخل بريدًا إلكترونيًا صحيحًا.");
    }
}
