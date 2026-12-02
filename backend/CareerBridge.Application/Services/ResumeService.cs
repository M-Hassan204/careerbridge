using System.Text.Json;
using CareerBridge.Application.Abstractions;
using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Domain.Applications;
using Microsoft.EntityFrameworkCore;

namespace CareerBridge.Application.Services;

public sealed class ResumeService(IApplicationDbContext db, IIdentityGateway identity, IResumePdfGenerator pdfGenerator, IFileStorage storage)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task<IReadOnlyList<ResumeDto>> ListAsync(Guid userId, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        var rows = await db.Resumes.AsNoTracking().Where(x => x.ProfileId == profileId).OrderByDescending(x => x.IsDefault).ThenBy(x => x.Title).ToListAsync(ct);
        return rows.Select(Map).ToArray();
    }

    public async Task<ResumeDto> CreateAsync(Guid userId, ResumeRequest request, CancellationToken ct)
    {
        Validate(request);
        var profileId = await ProfileId(userId, ct);
        var resume = new Resume(profileId, request.Title, JsonSerializer.Serialize(request.Content, JsonOptions), false);
        db.Resumes.Add(resume);
        await db.SaveChangesAsync(ct);
        if (request.IsDefault) await SetDefaultAsync(userId, resume.Id, ct);
        return await GetOwnedAsync(profileId, resume.Id, ct);
    }

    public async Task<ResumeDto> UpdateAsync(Guid userId, Guid resumeId, ResumeRequest request, CancellationToken ct)
    {
        Validate(request);
        var profileId = await ProfileId(userId, ct);
        var resume = await db.Resumes.SingleOrDefaultAsync(x => x.Id == resumeId && x.ProfileId == profileId, ct) ?? throw AppException.NotFound();
        var oldPdfStorageKey = resume.PdfStorageKey;
        resume.Update(request.Title, JsonSerializer.Serialize(request.Content, JsonOptions));
        resume.SetPdfStorageKey(null);
        await db.SaveChangesAsync(ct);
        if (!string.IsNullOrWhiteSpace(oldPdfStorageKey)) await storage.DeleteAsync(oldPdfStorageKey, ct);
        if (request.IsDefault && !resume.IsDefault) await SetDefaultAsync(userId, resume.Id, ct);
        return await GetOwnedAsync(profileId, resume.Id, ct);
    }

    public async Task SetDefaultAsync(Guid userId, Guid resumeId, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        var rows = await db.Resumes.Where(x => x.ProfileId == profileId).ToListAsync(ct);
        var target = rows.SingleOrDefault(x => x.Id == resumeId) ?? throw AppException.NotFound();
        foreach (var resume in rows) resume.SetDefault(resume.Id == target.Id);
        await db.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(Guid userId, Guid resumeId, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        var resume = await db.Resumes.SingleOrDefaultAsync(x => x.Id == resumeId && x.ProfileId == profileId, ct) ?? throw AppException.NotFound();
        db.Resumes.Remove(resume);
        await db.SaveChangesAsync(ct);
        if (!string.IsNullOrWhiteSpace(resume.PdfStorageKey)) await storage.DeleteAsync(resume.PdfStorageKey, ct);
        if (resume.IsDefault)
        {
            var next = await db.Resumes.Where(x => x.ProfileId == profileId).OrderBy(x => x.Title).FirstOrDefaultAsync(ct);
            if (next is not null) { next.SetDefault(true); await db.SaveChangesAsync(ct); }
        }
    }

    public async Task<byte[]> DownloadPdfAsync(Guid userId, Guid resumeId, string language, CancellationToken ct)
    {
        var profile = await db.JobSeekerProfiles.AsNoTracking()
            .Where(x => x.UserId == userId)
            .Select(x => new { x.Id, x.Headline, x.Location })
            .SingleOrDefaultAsync(ct) ?? throw AppException.NotFound("ملف الباحث غير موجود.");
        var resume = await db.Resumes.SingleOrDefaultAsync(x => x.Id == resumeId && x.ProfileId == profile.Id, ct) ?? throw AppException.NotFound();
        var content = JsonSerializer.Deserialize<ResumeContent>(resume.ContentJson, JsonOptions) ?? throw AppException.BadRequest("invalid_resume", "محتوى السيرة غير صالح.");
        var user = await identity.GetByIdAsync(userId, ct) ?? throw AppException.NotFound();
        var phone = !string.IsNullOrWhiteSpace(content.Phone) ? content.Phone : user.PhoneNumber;
        var headline = !string.IsNullOrWhiteSpace(content.TargetRole) ? content.TargetRole : profile.Headline;
        var location = !string.IsNullOrWhiteSpace(content.Location) ? content.Location : profile.Location;
        var model = new ResumePdfModel(
            content.Name, content.Email, phone, content.Summary,
            content.Education, content.Experience, content.Skills,
            headline, location, content.LinkedInUrl, content.PortfolioUrl,
            content.FieldOfInterest, content.ExperienceLevel, content.KeyStrengths,
            content.TechnicalSkills, content.SoftSkills, content.ToolsAndTechnologies,
            content.Projects, content.Certifications, content.Languages);
        var bytes = pdfGenerator.Generate(model, language == "en" ? "en" : "ar");
        if (bytes.Length is < 5 or > 10_000_000) throw new InvalidOperationException("The generated resume PDF has an invalid size.");
        var oldPdfStorageKey = resume.PdfStorageKey;
        var key = await storage.WriteAsync(bytes, ct);
        resume.SetPdfStorageKey(key);
        await db.SaveChangesAsync(ct);
        if (!string.IsNullOrWhiteSpace(oldPdfStorageKey)) await storage.DeleteAsync(oldPdfStorageKey, ct);
        return bytes;
    }

    private async Task<ResumeDto> GetOwnedAsync(Guid profileId, Guid resumeId, CancellationToken ct)
    {
        var row = await db.Resumes.AsNoTracking().SingleOrDefaultAsync(x => x.Id == resumeId && x.ProfileId == profileId, ct) ?? throw AppException.NotFound();
        return Map(row);
    }

    private async Task<Guid> ProfileId(Guid userId, CancellationToken ct)
    {
        var id = await db.JobSeekerProfiles.AsNoTracking().Where(x => x.UserId == userId).Select(x => x.Id).SingleOrDefaultAsync(ct);
        return id == Guid.Empty ? throw AppException.NotFound("ملف الباحث غير موجود.") : id;
    }

    private static ResumeDto Map(Resume resume)
    {
        var content = JsonSerializer.Deserialize<ResumeContent>(resume.ContentJson, JsonOptions) ?? EmptyContent;
        return new ResumeDto(resume.Id, resume.Title, content, resume.IsDefault, resume.UpdatedAt);
    }

    private static readonly ResumeContent EmptyContent = new("", "", null, null, [], [], []);

    private static void Validate(ResumeRequest request)
    {
        var content = request.Content;
        if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Trim().Length > 120 || content is null ||
            string.IsNullOrWhiteSpace(content.Name) || content.Name.Trim().Length > 160 || string.IsNullOrWhiteSpace(content.Email) ||
            content.Email.Length > 254 || content.Phone?.Length > 40 || content.Summary?.Length > 2000 ||
            content.Location?.Length > 120 || content.LinkedInUrl?.Length > 300 || content.PortfolioUrl?.Length > 300 ||
            content.TargetRole?.Length > 120 || content.FieldOfInterest?.Length > 160 || content.ExperienceLevel?.Length > 80 ||
            content.KeyStrengths?.Length > 500 ||
            content.Education.Count > 20 || content.Experience.Count > 20 || content.Skills.Count > 50 ||
            (content.TechnicalSkills?.Count ?? 0) > 50 || (content.SoftSkills?.Count ?? 0) > 50 ||
            (content.ToolsAndTechnologies?.Count ?? 0) > 50 || (content.Projects?.Count ?? 0) > 20 ||
            (content.Certifications?.Count ?? 0) > 20 || (content.Languages?.Count ?? 0) > 20 ||
            content.Skills.Any(x => string.IsNullOrWhiteSpace(x) || x.Length > 80) ||
            (content.TechnicalSkills?.Any(x => string.IsNullOrWhiteSpace(x) || x.Length > 80) ?? false) ||
            (content.SoftSkills?.Any(x => string.IsNullOrWhiteSpace(x) || x.Length > 80) ?? false) ||
            (content.ToolsAndTechnologies?.Any(x => string.IsNullOrWhiteSpace(x) || x.Length > 80) ?? false) ||
            content.Education.Any(x => string.IsNullOrWhiteSpace(x.Institution) || x.Institution.Length > 160 || x.Gpa?.Length > 20) ||
            content.Experience.Any(x => string.IsNullOrWhiteSpace(x.JobTitle) || x.JobTitle.Length > 120 || x.EmploymentType?.Length > 60 || x.Achievements?.Length > 2000) ||
            (content.Projects?.Any(x => string.IsNullOrWhiteSpace(x.Name) || x.Name.Length > 160 || x.Description?.Length > 2000 || x.Technologies?.Length > 300 || x.Role?.Length > 120 || x.Link?.Length > 300) ?? false) ||
            (content.Certifications?.Any(x => string.IsNullOrWhiteSpace(x.Name) || x.Name.Length > 160 || x.Issuer?.Length > 160 || x.IssueDate?.Length > 60 || x.CredentialUrl?.Length > 300) ?? false) ||
            (content.Languages?.Any(x => string.IsNullOrWhiteSpace(x.Name) || x.Name.Length > 80 || x.Proficiency?.Length > 80) ?? false))
            throw AppException.BadRequest("invalid_resume", "راجع بيانات السيرة: العناوين والحقول المطلوبة، والقوائم محدودة الحجم.");
        var json = JsonSerializer.Serialize(content, JsonOptions);
        if (json.Length > 20_000) throw AppException.BadRequest("resume_too_large", "محتوى السيرة طويل جدًا.");
    }
}
