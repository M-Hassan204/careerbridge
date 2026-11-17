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
        resume.Update(request.Title, JsonSerializer.Serialize(request.Content, JsonOptions));
        await db.SaveChangesAsync(ct);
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
        var profileId = await ProfileId(userId, ct);
        var resume = await db.Resumes.SingleOrDefaultAsync(x => x.Id == resumeId && x.ProfileId == profileId, ct) ?? throw AppException.NotFound();
        var content = JsonSerializer.Deserialize<ResumeContent>(resume.ContentJson, JsonOptions) ?? throw AppException.BadRequest("invalid_resume", "محتوى السيرة غير صالح.");
        _ = await identity.GetByIdAsync(userId, ct) ?? throw AppException.NotFound();
        var model = new ResumePdfModel(content.Name, content.Email, content.Phone, content.Summary, content.Education, content.Experience, content.Skills);
        var bytes = pdfGenerator.Generate(model, language == "en" ? "en" : "ar");
        if (bytes.Length is < 5 or > 10_000_000) throw new InvalidOperationException("The generated resume PDF has an invalid size.");
        if (!string.IsNullOrWhiteSpace(resume.PdfStorageKey)) await storage.DeleteAsync(resume.PdfStorageKey, ct);
        var key = await storage.WriteAsync(bytes, ct);
        resume.SetPdfStorageKey(key);
        await db.SaveChangesAsync(ct);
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
            content.Education.Count > 20 || content.Experience.Count > 20 || content.Skills.Count > 50 ||
            content.Skills.Any(x => string.IsNullOrWhiteSpace(x) || x.Length > 80) || content.Education.Any(x => string.IsNullOrWhiteSpace(x.Institution) || x.Institution.Length > 160) ||
            content.Experience.Any(x => string.IsNullOrWhiteSpace(x.JobTitle) || x.JobTitle.Length > 120))
            throw AppException.BadRequest("invalid_resume", "راجع بيانات السيرة: العناوين والحقول مطلوبة، والقوائم محدودة الحجم.");
        var json = JsonSerializer.Serialize(content, JsonOptions);
        if (json.Length > 20_000) throw AppException.BadRequest("resume_too_large", "محتوى السيرة طويل جدًا.");
    }
}
