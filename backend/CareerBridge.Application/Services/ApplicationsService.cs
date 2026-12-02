using CareerBridge.Application.Abstractions;
using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Domain;
using CareerBridge.Domain.Applications;
using CareerBridge.Domain.Notifications;
using Microsoft.EntityFrameworkCore;

namespace CareerBridge.Application.Services;

public sealed class ApplicationsService(IApplicationDbContext db)
{
    public async Task<IReadOnlyList<ApplicationDto>> MineAsync(Guid userId, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        return await db.JobApplications.AsNoTracking().Where(x => x.ProfileId == profileId).Include(x => x.Job).ThenInclude(x => x!.Company)
            .OrderByDescending(x => x.AppliedAt).Select(x => new ApplicationDto(x.Id, x.JobId, x.Job!.Title, x.Job.Company!.Name,
                x.Status, x.AppliedAt, x.UpdatedAt, x.CoverLetter, x.ResumeId)).ToListAsync(ct);
    }

    public async Task<ApplicationDto> ApplyAsync(Guid userId, ApplicationRequest request, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        var now = DateTimeOffset.UtcNow;
        var job = await db.Jobs.AsNoTracking().Include(x => x.Company).SingleOrDefaultAsync(x => x.Id == request.JobId, ct)
            ?? throw AppException.NotFound("الفرصة غير موجودة.");
        if (job.Status != JobStatus.Published || job.Company?.ReviewStatus != ReviewStatus.Approved || job.ClosingAt <= now)
            throw AppException.Conflict("job_unavailable", "الفرصة لم تعد متاحة للتقديم.");
        if (await db.JobApplications.AnyAsync(x => x.JobId == job.Id && x.ProfileId == profileId, ct))
            throw AppException.Conflict("duplicate_application", "سبق أن قدمت على هذه الفرصة.");
        if (request.ResumeId is not null && !await db.Resumes.AnyAsync(x => x.Id == request.ResumeId && x.ProfileId == profileId, ct))
            throw AppException.BadRequest("invalid_resume", "السيرة المختارة لا تخص حسابك.");
        var resumeId = request.ResumeId ?? await db.Resumes.AsNoTracking()
            .Where(x => x.ProfileId == profileId && x.IsDefault)
            .Select(x => (Guid?)x.Id)
            .SingleOrDefaultAsync(ct);
        var application = new JobApplication(job.Id, profileId, resumeId, request.CoverLetter, now);
        db.JobApplications.Add(application);
        db.UserNotifications.Add(new UserNotification(job.Company!.OwnerUserId, NotificationType.ApplicationReceived,
            "طلب تقديم جديد", $"أرسل متقدم طلبًا على فرصة «{job.Title}».", $"/recruiter/jobs/{job.Id}/applicants", now));
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException) { throw AppException.Conflict("duplicate_application", "سبق أن قدمت على هذه الفرصة."); }
        return new ApplicationDto(application.Id, job.Id, job.Title, job.Company!.Name, application.Status,
            application.AppliedAt, application.UpdatedAt, application.CoverLetter, application.ResumeId);
    }

    public async Task WithdrawAsync(Guid userId, Guid applicationId, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        var application = await db.JobApplications.Include(x => x.Job).ThenInclude(x => x!.Company)
            .SingleOrDefaultAsync(x => x.Id == applicationId && x.ProfileId == profileId, ct) ?? throw AppException.NotFound();
        var now = DateTimeOffset.UtcNow;
        application.TransitionTo(ApplicationStatus.Withdrawn, now);
        db.UserNotifications.Add(new UserNotification(application.Job!.Company!.OwnerUserId, NotificationType.ApplicationWithdrawn,
            "سحب متقدم طلبه", $"سحب متقدم طلبه على فرصة «{application.Job.Title}».", $"/recruiter/jobs/{application.JobId}/applicants", now));
        await db.SaveChangesAsync(ct);
    }

    private async Task<Guid> ProfileId(Guid userId, CancellationToken ct)
    {
        var id = await db.JobSeekerProfiles.AsNoTracking().Where(x => x.UserId == userId).Select(x => x.Id).SingleOrDefaultAsync(ct);
        return id == Guid.Empty ? throw AppException.NotFound("ملف الباحث غير موجود.") : id;
    }
}
