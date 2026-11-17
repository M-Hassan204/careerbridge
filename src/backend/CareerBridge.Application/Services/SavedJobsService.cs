using CareerBridge.Application.Abstractions;
using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Domain.Applications;
using Microsoft.EntityFrameworkCore;

namespace CareerBridge.Application.Services;

public sealed class SavedJobsService(IApplicationDbContext db)
{
    public async Task<PageResult<SavedJobDto>> ListAsync(Guid userId, int page, int pageSize, CancellationToken ct)
    {
        var profileId = await ProfileIdAsync(userId, ct);
        (page, pageSize) = PageRequest.Normalize(page, pageSize);
        var query = db.SavedJobs.AsNoTracking().Where(x => x.ProfileId == profileId);
        var total = await query.CountAsync(ct);
        var now = DateTimeOffset.UtcNow;
        var rows = await query.Include(x => x.Job).ThenInclude(x => x!.Company).Include(x => x.Job).ThenInclude(x => x!.Category)
            .Include(x => x.Job).ThenInclude(x => x!.RequiredSkills).ThenInclude(x => x.Skill)
            .OrderByDescending(x => x.SavedAt).ThenBy(x => x.JobId).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        var jobIds = rows.Select(x => x.JobId).ToArray();
        var availableIds = await JobsService.PublicJobs(db, now).Where(x => jobIds.Contains(x.Id)).Select(x => x.Id).ToHashSetAsync(ct);
        var items = rows.Select(saved =>
        {
            var isAvailable = availableIds.Contains(saved.JobId);
            return new SavedJobDto(saved.JobId, saved.SavedAt, isAvailable,
                isAvailable ? JobsService.ToListItem(saved.Job!, true) : null);
        }).ToArray();
        return new PageResult<SavedJobDto>(items, page, pageSize, total);
    }

    public async Task SaveAsync(Guid userId, Guid jobId, CancellationToken ct)
    {
        var profileId = await ProfileIdAsync(userId, ct);
        var now = DateTimeOffset.UtcNow;
        if (await db.SavedJobs.AnyAsync(x => x.ProfileId == profileId && x.JobId == jobId, ct)) return;
        if (!await JobsService.PublicJobs(db, now).AnyAsync(x => x.Id == jobId, ct))
            throw AppException.Conflict("job_unavailable", "لا يمكن حفظ فرصة غير منشورة أو انتهى موعدها.");

        db.SavedJobs.Add(new SavedJob(profileId, jobId, now));
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException)
        {
            if (await db.SavedJobs.AsNoTracking().AnyAsync(x => x.ProfileId == profileId && x.JobId == jobId, ct)) return;
            throw;
        }
    }

    public async Task RemoveAsync(Guid userId, Guid jobId, CancellationToken ct)
    {
        var profileId = await ProfileIdAsync(userId, ct);
        var saved = await db.SavedJobs.SingleOrDefaultAsync(x => x.ProfileId == profileId && x.JobId == jobId, ct);
        if (saved is null) return;
        db.SavedJobs.Remove(saved);
        await db.SaveChangesAsync(ct);
    }

    private async Task<Guid> ProfileIdAsync(Guid userId, CancellationToken ct)
    {
        var id = await db.JobSeekerProfiles.AsNoTracking().Where(x => x.UserId == userId)
            .Select(x => (Guid?)x.Id).SingleOrDefaultAsync(ct);
        return id ?? throw AppException.NotFound("ملف الباحث غير موجود.");
    }
}
