using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using CareerBridge.Application.Abstractions;
using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Domain;
using CareerBridge.Domain.Companies;
using CareerBridge.Domain.Opportunities;
using CareerBridge.Domain.Universities;
using CareerBridge.Domain.Notifications;
using Microsoft.EntityFrameworkCore;

namespace CareerBridge.Application.Services;

public sealed class AdminService(IApplicationDbContext db, IIdentityGateway identity)
{
    public async Task<AdminOverviewDto> OverviewAsync(CancellationToken ct) => new(
        await db.Companies.CountAsync(x => x.ReviewStatus == ReviewStatus.Pending, ct),
        await db.Jobs.CountAsync(x => x.Status == JobStatus.PendingReview, ct),
        await db.Jobs.CountAsync(x => x.Status == JobStatus.Published, ct),
        await db.Universities.CountAsync(x => x.IsActive, ct));

    public async Task<PageResult<CompanyDto>> PendingCompaniesAsync(int page, int pageSize, CancellationToken ct)
    {
        (page, pageSize) = PageRequest.Normalize(page, pageSize);
        var query = db.Companies.AsNoTracking().Where(x => x.ReviewStatus == ReviewStatus.Pending);
        var total = await query.CountAsync(ct);
        var rows = await query.OrderBy(x => x.CreatedAt).ThenBy(x => x.Id).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return new PageResult<CompanyDto>(rows.Select(Map).ToArray(), page, pageSize, total);
    }

    public async Task<CompanyDto> ReviewCompanyAsync(Guid id, ReviewRequest request, CancellationToken ct)
    {
        var company = await db.Companies.SingleOrDefaultAsync(x => x.Id == id, ct) ?? throw AppException.NotFound();
        if (company.ReviewStatus != ReviewStatus.Pending) throw AppException.Conflict("already_reviewed", "تمت مراجعة الشركة بالفعل.");
        ValidateReason(request);
        company.Decide(request.Approve, request.Reason);
        db.UserNotifications.Add(new UserNotification(company.OwnerUserId, NotificationType.CompanyReviewResult,
            "نتيجة مراجعة الشركة", request.Approve ? "اعتمدت الإدارة ملف الشركة. يمكنك متابعة إعداد الفرص." : "لم تعتمد الإدارة ملف الشركة. راجع ملاحظة المراجعة من لوحة الشركة.",
            "/recruiter", DateTimeOffset.UtcNow));
        await db.SaveChangesAsync(ct);
        return Map(company);
    }

    public async Task<PageResult<JobListItemDto>> PendingJobsAsync(int page, int pageSize, CancellationToken ct)
    {
        (page, pageSize) = PageRequest.Normalize(page, pageSize);
        var query = db.Jobs.AsNoTracking().Where(x => x.Status == JobStatus.PendingReview);
        var total = await query.CountAsync(ct);
        var rows = await query.Include(x => x.Company).Include(x => x.Category).Include(x => x.RequiredSkills).ThenInclude(x => x.Skill)
            .OrderBy(x => x.CreatedAt).ThenBy(x => x.Id).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return new PageResult<JobListItemDto>(rows.Select(job => JobsService.ToListItem(job)).ToArray(), page, pageSize, total);
    }

    public async Task<JobReviewDto> PendingJobDetailsAsync(Guid id, CancellationToken ct)
    {
        var job = await db.Jobs.AsNoTracking().Include(x => x.Company).Include(x => x.Category)
            .Include(x => x.RequiredSkills).ThenInclude(x => x.Skill)
            .SingleOrDefaultAsync(x => x.Id == id && x.Status == JobStatus.PendingReview, ct) ?? throw AppException.NotFound();
        return new JobReviewDto(job.Id, job.Title, job.Description, job.Company!.Name, job.Company.Location,
            job.Company.ReviewStatus.ToString(), job.Company.ReviewReason, job.Location, job.Category!.Name, job.OpportunityType,
            job.WorkMode, job.MinimumSalary, job.MaximumSalary, job.SalaryCurrency, job.ClosingAt,
            job.RequiredSkills.Select(x => x.Skill!.Name).Order().ToArray());
    }

    public async Task<JobListItemDto> ReviewJobAsync(Guid id, ReviewRequest request, CancellationToken ct)
    {
        var job = await db.Jobs.Include(x => x.Company).Include(x => x.Category).Include(x => x.RequiredSkills).ThenInclude(x => x.Skill)
            .SingleOrDefaultAsync(x => x.Id == id, ct) ?? throw AppException.NotFound();
        ValidateReason(request);
        if (request.Approve)
        {
            if (job.Company?.ReviewStatus != ReviewStatus.Approved) throw AppException.Conflict("company_not_approved", "اعتمد الشركة أولًا قبل نشر الفرصة.");
            job.Approve(DateTimeOffset.UtcNow);
        }
        else job.Reject(request.Reason ?? string.Empty);
        db.UserNotifications.Add(new UserNotification(job.Company!.OwnerUserId, NotificationType.JobReviewResult,
            "نتيجة مراجعة الفرصة", request.Approve ? "اعتمدت الإدارة الفرصة وأصبحت منشورة." : "لم تعتمد الإدارة الفرصة. راجع ملاحظة المراجعة من صفحة الفرص.",
            "/recruiter/jobs", DateTimeOffset.UtcNow));
        await db.SaveChangesAsync(ct);
        return JobsService.ToListItem(job);
    }

    public async Task<PageResult<UserSummaryDto>> UsersAsync(string? search, int page, int pageSize, CancellationToken ct)
    {
        (page, pageSize) = PageRequest.Normalize(page, pageSize);
        return await identity.GetUsersAsync(search, page, pageSize, ct);
    }

    public async Task SuspendUserAsync(Guid actorUserId, Guid userId, bool suspended, CancellationToken ct)
    {
        if (actorUserId == userId && suspended) throw AppException.BadRequest("cannot_suspend_self", "لا يمكن إيقاف حسابك من الجلسة الحالية.");
        if (await identity.GetByIdAsync(userId, ct) is null) throw AppException.NotFound();
        await identity.SetSuspendedAsync(userId, suspended, ct);
    }

    public async Task<IReadOnlyList<CategoryDto>> CategoriesAsync(CancellationToken ct) => await db.Categories.AsNoTracking().OrderBy(x => x.Name)
        .Select(x => new CategoryDto(x.Id, x.Name, x.Slug, x.IsActive)).ToListAsync(ct);

    public async Task<CategoryDto> CreateCategoryAsync(string name, CancellationToken ct)
    {
        var slug = await CreateCategorySlugAsync(name, ct);
        ValidateSlug(slug);
        var category = new Category(name, slug);
        db.Categories.Add(category);
        try { await db.SaveChangesAsync(ct); } catch (DbUpdateException) { throw AppException.Conflict("duplicate_category", "اسم التصنيف أو رابطه مستخدم بالفعل."); }
        return new CategoryDto(category.Id, category.Name, category.Slug, category.IsActive);
    }

    private async Task<string> CreateCategorySlugAsync(string name, CancellationToken ct)
    {
        var arabic = new Dictionary<char, string>
        {
            ['ا']="a", ['أ']="a", ['إ']="i", ['آ']="a", ['ب']="b", ['ت']="t", ['ث']="th", ['ج']="j", ['ح']="h", ['خ']="kh",
            ['د']="d", ['ذ']="dh", ['ر']="r", ['ز']="z", ['س']="s", ['ش']="sh", ['ص']="s", ['ض']="d", ['ط']="t", ['ظ']="z",
            ['ع']="a", ['غ']="gh", ['ف']="f", ['ق']="q", ['ك']="k", ['ل']="l", ['م']="m", ['ن']="n", ['ه']="h", ['و']="w",
            ['ي']="y", ['ى']="a", ['ة']="h", ['ء']="", ['ؤ']="u", ['ئ']="y"
        };
        var normalized = name.Trim().ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder();
        var separator = false;
        foreach (var character in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(character) == UnicodeCategory.NonSpacingMark) continue;
            var value = arabic.TryGetValue(character, out var transliteration) ? transliteration :
                character is >= 'a' and <= 'z' or >= '0' and <= '9' ? character.ToString() : "";
            if (value.Length == 0) { separator = builder.Length > 0; continue; }
            if (separator && builder[^1] != '-') builder.Append('-');
            builder.Append(value);
            separator = false;
        }
        var baseSlug = builder.ToString().Trim('-');
        if (baseSlug.Length == 0) baseSlug = "category";
        if (baseSlug.Length > 110) baseSlug = baseSlug[..110].TrimEnd('-');
        var slug = baseSlug;
        var suffix = 2;
        while (await db.Categories.AnyAsync(x => x.Slug == slug, ct))
        {
            var ending = $"-{suffix++}";
            slug = $"{baseSlug[..Math.Min(baseSlug.Length, 120 - ending.Length)]}{ending}";
        }
        return slug;
    }

    public async Task<CategoryDto> UpdateCategoryAsync(Guid id, string name, string slug, bool isActive, CancellationToken ct)
    {
        ValidateSlug(slug);
        var category = await db.Categories.SingleOrDefaultAsync(x => x.Id == id, ct) ?? throw AppException.NotFound();
        category.Rename(name, slug); category.SetActive(isActive);
        try { await db.SaveChangesAsync(ct); } catch (DbUpdateException) { throw AppException.Conflict("duplicate_category", "رابط التصنيف مستخدم بالفعل."); }
        return new CategoryDto(category.Id, category.Name, category.Slug, category.IsActive);
    }
    public async Task<IReadOnlyList<SkillDto>> AllSkillsAsync(CancellationToken ct) =>
        await db.Skills.AsNoTracking()
            .OrderBy(x => x.Name)
            .Select(x => new SkillDto(x.Id, x.Name, x.CategoryId, x.IsActive))
            .ToListAsync(ct);

    public async Task<SkillDto> CreateSkillAsync(string name, Guid categoryId, CancellationToken ct)
    {
        if (!await db.Categories.AnyAsync(x => x.Id == categoryId && x.IsActive, ct))
            throw AppException.BadRequest("invalid_category", "التخصص المحدد غير متاح.");

        var skill = new Skill(name, categoryId);
        db.Skills.Add(skill);
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            throw AppException.Conflict("duplicate_skill", "المهارة موجودة بالفعل لهذا التخصص.");
        }
        return new SkillDto(skill.Id, skill.Name, skill.CategoryId, skill.IsActive);
    }
    public async Task<SkillDto> UpdateSkillAsync(Guid id, string name, Guid categoryId, bool isActive, CancellationToken ct)
    {
        if (!await db.Categories.AnyAsync(x => x.Id == categoryId && x.IsActive, ct))
            throw AppException.BadRequest("invalid_category", "التخصص المحدد غير متاح.");

        var skill = await db.Skills.SingleOrDefaultAsync(x => x.Id == id, ct) ?? throw AppException.NotFound();
        skill.Rename(name);
        skill.SetCategory(categoryId);
        skill.SetActive(isActive);
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            throw AppException.Conflict("duplicate_skill", "المهارة موجودة بالفعل لهذا التخصص.");
        }
        return new SkillDto(skill.Id, skill.Name, skill.CategoryId, skill.IsActive);
    }
    public async Task<IReadOnlyList<UniversityDto>> UniversitiesAsync(CancellationToken ct) => await db.Universities.AsNoTracking().OrderBy(x => x.Name)
        .Select(x => new UniversityDto(x.Id, x.Name, x.Location, x.Slug, x.IsActive, x.WebsiteUrl)).ToListAsync(ct);

    public async Task<UniversityDto> CreateUniversityAsync(UniversityRequest request, CancellationToken ct)
    {
        ValidateNameAndLocation(request.Name, request.Location);
        var websiteUrl = ValidateWebsiteUrl(request.WebsiteUrl);
        var university = new University(request.Name, request.Location, CreateUniversitySlug(request.Name, websiteUrl), websiteUrl); db.Universities.Add(university);
        try { await db.SaveChangesAsync(ct); } catch (DbUpdateException) { throw AppException.Conflict("duplicate_university", "اسم الجامعة أو رابطها مستخدم بالفعل."); }
        return Map(university);
    }

    public async Task<UniversityDto> UpdateUniversityAsync(Guid id, UniversityRequest request, bool isActive, CancellationToken ct)
    {
        ValidateNameAndLocation(request.Name, request.Location);
        var websiteUrl = ValidateWebsiteUrl(request.WebsiteUrl);
        var university = await db.Universities.SingleOrDefaultAsync(x => x.Id == id, ct) ?? throw AppException.NotFound();
        university.Rename(request.Name, request.Location, university.Slug, websiteUrl); university.SetActive(isActive);
        try { await db.SaveChangesAsync(ct); } catch (DbUpdateException) { throw AppException.Conflict("duplicate_university", "رابط الجامعة مستخدم بالفعل."); }
        return Map(university);
    }

    public async Task<UserDto> CreateUniversityRepresentativeAsync(UniversityRepresentativeRequest request, CancellationToken ct)
    {
        if (!await db.Universities.AnyAsync(x => x.Id == request.UniversityId && x.IsActive, ct))
            throw AppException.BadRequest("invalid_university", "الجامعة غير متاحة.");
        ValidateName(request.FirstName); ValidateName(request.LastName);
        if (string.IsNullOrWhiteSpace(request.Email) || !request.Email.Contains('@')) throw AppException.BadRequest("invalid_email", "البريد الإلكتروني غير صحيح.");
        var user = await identity.CreateAsync(request.Email.Trim(), request.Password, request.FirstName.Trim(), request.LastName.Trim(), CareerRoles.UniversityRepresentative, ct);
        db.UniversityRepresentatives.Add(new UniversityRepresentative(user.Id, request.UniversityId));
        await db.SaveChangesAsync(ct);
        return user;
    }

    private static void ValidateReason(ReviewRequest request)
    {
        if (!request.Approve && (string.IsNullOrWhiteSpace(request.Reason) || request.Reason.Trim().Length > 500))
            throw AppException.BadRequest("review_reason_required", "اكتب سبب الرفض في 500 حرف أو أقل.");
    }

    private static void ValidateSlug(string slug)
    {
        if (string.IsNullOrWhiteSpace(slug) || slug.Length > 160 || !Regex.IsMatch(slug, "^[a-z0-9]+(?:-[a-z0-9]+)*$"))
            throw AppException.BadRequest("invalid_slug", "استخدم حروفًا إنجليزية صغيرة وأرقامًا وواصلات فقط في الرابط.");
    }

    private static string? ValidateWebsiteUrl(string? websiteUrl)
    {
        if (string.IsNullOrWhiteSpace(websiteUrl)) return null;
        var value = websiteUrl.Trim();
        if (value.Length > 500 ||
            !Uri.TryCreate(value, UriKind.Absolute, out var uri) ||
            (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps) ||
            string.IsNullOrWhiteSpace(uri.Host))
            throw AppException.BadRequest("invalid_university_url", "أدخل رابطًا صحيحًا يبدأ بـ https:// أو http://.");
        return uri.ToString().TrimEnd('/');
    }

    private static string CreateUniversitySlug(string name, string? websiteUrl)
    {
        var source = websiteUrl is null ? name : new Uri(websiteUrl).IdnHost;
        var slug = Regex.Replace(source.ToLowerInvariant(), "[^a-z0-9]+", "-").Trim('-');
        if (slug.StartsWith("www-", StringComparison.Ordinal)) slug = slug[4..];
        if (slug.Length > 160) slug = slug[..160].TrimEnd('-');
        return string.IsNullOrWhiteSpace(slug) ? $"university-{Guid.NewGuid():N}" : slug;
    }

    private static void ValidateNameAndLocation(string name, string location)
    {
        if (string.IsNullOrWhiteSpace(name) || name.Trim().Length > 160 ||
            string.IsNullOrWhiteSpace(location) || location.Trim().Length > 120)
            throw AppException.BadRequest("invalid_university", "اسم الجامعة وموقعها مطلوبان.");
    }

    private static void ValidateName(string value)
    {
        if (string.IsNullOrWhiteSpace(value) || value.Trim().Length > 80) throw AppException.BadRequest("invalid_name", "الاسم مطلوب.");
    }

    private static CompanyDto Map(CareerBridge.Domain.Companies.Company x) => new(x.Id, x.Name, x.Location, x.Industry, x.Description, x.WebsiteUrl, x.ReviewStatus.ToString(), x.ReviewReason, x.ContactPhone);
    private static UniversityDto Map(University x) => new(x.Id, x.Name, x.Location, x.Slug, x.IsActive, x.WebsiteUrl);
}
