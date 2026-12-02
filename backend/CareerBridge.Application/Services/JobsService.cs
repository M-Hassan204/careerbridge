using CareerBridge.Application.Abstractions;
using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Domain;
using CareerBridge.Domain.Opportunities;
using Microsoft.EntityFrameworkCore;

namespace CareerBridge.Application.Services;

public sealed class JobsService(IApplicationDbContext db)
{
    public async Task<PageResult<JobListItemDto>> SearchAsync(JobSearchQuery request, Guid? seekerUserId, CancellationToken ct)
    {
        if (request.Search?.Length > 100 || request.Location?.Length > 120)
            throw AppException.BadRequest("invalid_filter", "معايير البحث أطول من المسموح.");
        var (page, pageSize) = PageRequest.Normalize(request.Page, request.PageSize);
        var query = PublicJobs(DateTimeOffset.UtcNow);
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();
            query = query.Where(j => j.Title.Contains(search) || j.Description.Contains(search) || j.Company!.Name.Contains(search));
        }
        if (request.CategoryId is not null) query = query.Where(j => j.CategoryId == request.CategoryId);
        if (!string.IsNullOrWhiteSpace(request.Location)) query = query.Where(j => j.Location.Contains(request.Location.Trim()));
        if (request.Type is not null) query = query.Where(j => j.OpportunityType == request.Type);
        if (request.WorkMode is not null) query = query.Where(j => j.WorkMode == request.WorkMode);
        if (request.SkillId is not null) query = query.Where(j => j.RequiredSkills.Any(s => s.SkillId == request.SkillId));
        var total = await query.CountAsync(ct);
        var rows = await query.OrderByDescending(j => j.PublishedAt).ThenBy(j => j.Id).Skip((page - 1) * pageSize).Take(pageSize)
            .Include(j => j.Company).Include(j => j.Category).Include(j => j.RequiredSkills).ThenInclude(s => s.Skill).ToListAsync(ct);
        var savedIds = await SavedJobIdsAsync(seekerUserId, rows.Select(x => x.Id), ct);
        return new PageResult<JobListItemDto>(rows.Select(job => ToListItem(job, savedIds.Contains(job.Id))).ToArray(), page, pageSize, total);
    }

    public async Task<JobDetailsDto> GetAsync(Guid id, Guid? seekerUserId, CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;
        var job = await PublicJobs(now).Include(j => j.Company).Include(j => j.Category)
            .Include(j => j.RequiredSkills).ThenInclude(s => s.Skill).SingleOrDefaultAsync(j => j.Id == id, ct);
        if (job is null) throw AppException.NotFound("الفرصة غير متاحة.");
        var savedIds = await SavedJobIdsAsync(seekerUserId, [job.Id], ct);
        return new JobDetailsDto(job.Id, job.Title, job.Description,
            job.Company!.Name, job.Company.Location, job.Company.WebsiteUrl, job.Company.Industry, job.Location, job.Category!.Name,
            job.OpportunityType, job.WorkMode, job.MinimumSalary, job.MaximumSalary, job.SalaryCurrency, job.ClosingAt,
            job.PublishedAt, SkillNames(job), savedIds.Contains(job.Id));
    }

    public async Task<IReadOnlyList<CategoryDto>> CategoriesAsync(CancellationToken ct) => await db.Categories.AsNoTracking()
        .Where(x => x.IsActive && x.Slug != "general-skills").OrderBy(x => x.Name).Select(x => new CategoryDto(x.Id, x.Name, x.Slug, x.IsActive)).ToListAsync(ct);

    public async Task<IReadOnlyList<SkillDto>> SkillsAsync(Guid? categoryId, CancellationToken ct)
    {
        var query = db.Skills.AsNoTracking().Where(x => x.IsActive);

        if (categoryId is not null)
            query = query.Where(x => x.CategoryId == categoryId || x.Category!.Slug == "general-skills");

        return await query
            .OrderBy(x => x.Name)
            .Select(x => new SkillDto(x.Id, x.Name, x.CategoryId, x.IsActive, x.Category!.Slug))
            .ToListAsync(ct);
    }
    public async Task<IReadOnlyList<RecommendationDto>> SkillRecommendationsAsync(Guid userId, CancellationToken ct)
    {
        var profile = await db.JobSeekerProfiles.AsNoTracking().Include(p => p.Skills).ThenInclude(x => x.Skill)
            .SingleOrDefaultAsync(p => p.UserId == userId, ct) ?? throw AppException.NotFound("أكمل ملف الباحث أولًا.");
        var candidateSkills = profile.Skills.Select(x => x.Skill!.Name).ToArray();
        var jobs = await PublicJobs(DateTimeOffset.UtcNow).Include(j => j.Company).Include(j => j.Category)
            .Include(j => j.RequiredSkills).ThenInclude(x => x.Skill).OrderByDescending(j => j.PublishedAt).ThenBy(j => j.Id).Take(100).ToListAsync(ct);
        var jobIds = jobs.Select(j => j.Id).ToArray();
        var savedIds = await db.SavedJobs.AsNoTracking().Where(x => x.ProfileId == profile.Id && jobIds.Contains(x.JobId))
            .Select(x => x.JobId).ToHashSetAsync(ct);
        return jobs.Select(job =>
        {
            var match = SkillMatcher.Match(SkillNames(job), candidateSkills);
            return new RecommendationDto(ToListItem(job, savedIds.Contains(job.Id)), match.Score, match.Matched, match.Missing);
        }).OrderByDescending(x => x.Score ?? -1).ThenBy(x => x.Job.Title).ToArray();
    }

    internal static IQueryable<Job> PublicJobs(IApplicationDbContext db, DateTimeOffset now) => db.Jobs.AsNoTracking()
        .Where(j => j.Status == JobStatus.Published && j.Company!.ReviewStatus == ReviewStatus.Approved && (j.ClosingAt == null || j.ClosingAt > now));

    private IQueryable<Job> PublicJobs(DateTimeOffset now) => PublicJobs(db, now);

    internal static JobListItemDto ToListItem(Job job, bool isSaved = false) => new(job.Id, job.Title, job.Company!.Name, job.Location,
        job.Category!.Name, job.OpportunityType, job.WorkMode, job.MinimumSalary, job.MaximumSalary, job.SalaryCurrency,
        job.ClosingAt, job.PublishedAt, SkillNames(job), job.Status, job.ReviewReason, isSaved);

    private async Task<HashSet<Guid>> SavedJobIdsAsync(Guid? seekerUserId, IEnumerable<Guid> jobIds, CancellationToken ct)
    {
        if (seekerUserId is null) return [];
        var ids = jobIds.Distinct().ToArray();
        if (ids.Length == 0) return [];
        var profileId = await db.JobSeekerProfiles.AsNoTracking().Where(x => x.UserId == seekerUserId)
            .Select(x => (Guid?)x.Id).SingleOrDefaultAsync(ct);
        if (profileId is null) return [];
        return await db.SavedJobs.AsNoTracking().Where(x => x.ProfileId == profileId && ids.Contains(x.JobId))
            .Select(x => x.JobId).ToHashSetAsync(ct);
    }

    internal static IReadOnlyList<string> SkillNames(Job job) => job.RequiredSkills.Select(x => x.Skill!.Name).Order(StringComparer.OrdinalIgnoreCase).ToArray();
}
