using CareerBridge.Application.Abstractions;
using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Domain;
using CareerBridge.Domain.Accounts;
using CareerBridge.Domain.Notifications;
using Microsoft.EntityFrameworkCore;

namespace CareerBridge.Application.Services;

public sealed class ProfileService(IApplicationDbContext db, IIdentityGateway identity)
{
    public async Task<ProfileDto> GetAsync(Guid userId, CancellationToken ct)
    {
        var profile = await ProfileQuery(userId).SingleOrDefaultAsync(ct) ?? throw AppException.NotFound("ملف الباحث غير موجود.");
        var user = await identity.GetByIdAsync(userId, ct) ?? throw AppException.NotFound();
        return Map(profile, user);
    }

    public async Task<ProfileDto> UpdateAsync(Guid userId, ProfileUpdateRequest request, CancellationToken ct)
    {
        var profile = await db.JobSeekerProfiles.SingleOrDefaultAsync(x => x.UserId == userId, ct) ?? throw AppException.NotFound();
        var universityStudentId = string.IsNullOrWhiteSpace(request.UniversityStudentId) ? null : request.UniversityStudentId.Trim();
        if (request.UniversityId is not null && !await db.Universities.AnyAsync(x => x.Id == request.UniversityId && x.IsActive, ct))
            throw AppException.BadRequest("invalid_university", "الجامعة غير متاحة.");
        if (request.UniversityId is not null && !request.UniversityRecommendationsConsent)
            throw AppException.BadRequest("university_consent_required", "وافق على طلب ربط الملف بالجامعة قبل إرساله للمراجعة.");
        if (request.UniversityId is not null && string.IsNullOrWhiteSpace(universityStudentId))
            throw AppException.BadRequest("university_student_id_required", "أدخل رقمك الجامعي قبل إرسال طلب الارتباط.");
        if (universityStudentId?.Length > 80)
            throw AppException.BadRequest("invalid_university_student_id", "رقم الطالب الجامعي يجب ألا يتجاوز 80 حرفًا.");
        if (request.UniversityReferralConsent && request.UniversityId is null)
            throw AppException.BadRequest("university_required_for_referral", "اختر الجامعة ووافق على الربط قبل تفعيل الترشيح للشركات.");
        if (request.UniversityId is not null && universityStudentId is not null &&
            await db.JobSeekerProfiles.AsNoTracking().AnyAsync(x => x.UserId != userId &&
                x.UniversityId == request.UniversityId && x.UniversityStudentId == universityStudentId, ct))
            throw AppException.Conflict("university_student_id_in_use", "رقم الطالب مسجل بالفعل لدى هذه الجامعة. راجع الرقم أو تواصل مع ممثل الجامعة.");
        var previousUniversityId = profile.UniversityId;
        var previousUniversityStudentId = profile.UniversityStudentId;
        var previousAffiliationStatus = profile.UniversityAffiliationStatus;
        profile.Update(request.Headline, request.Summary, request.Location);
        var now = DateTimeOffset.UtcNow;
        profile.RequestUniversity(request.UniversityId, universityStudentId, request.UniversityRecommendationsConsent,
            request.UniversityReferralConsent, now);
        var submittedNewRequest = profile.UniversityId is not null && profile.UniversityAffiliationStatus == UniversityAffiliationStatus.Pending &&
            (previousUniversityId != profile.UniversityId || previousUniversityStudentId != profile.UniversityStudentId ||
             previousAffiliationStatus != UniversityAffiliationStatus.Pending);
        if (submittedNewRequest)
        {
            var representativeIds = await db.UniversityRepresentatives.AsNoTracking().Where(x => x.UniversityId == profile.UniversityId)
                .Select(x => x.UserId).ToArrayAsync(ct);
            foreach (var representativeId in representativeIds)
                db.UserNotifications.Add(new UserNotification(representativeId, NotificationType.AffiliationRequestReceived,
                    "طلب ارتباط جامعي جديد", "أرسل طالب طلبًا للانضمام إلى سجل الجامعة. راجع الطلب في مساحة الجامعة.", "/university", now));
        }
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException)
        {
            if (request.UniversityId is not null && universityStudentId is not null &&
                await db.JobSeekerProfiles.AsNoTracking().AnyAsync(x => x.UserId != userId &&
                    x.UniversityId == request.UniversityId && x.UniversityStudentId == universityStudentId, ct))
                throw AppException.Conflict("university_student_id_in_use", "رقم الطالب مسجل بالفعل لدى هذه الجامعة. راجع الرقم أو تواصل مع ممثل الجامعة.");
            throw;
        }
        return await GetAsync(userId, ct);
    }

    public async Task<IReadOnlyList<EducationDto>> GetEducationAsync(Guid userId, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        return await db.Educations.AsNoTracking().Where(x => x.ProfileId == profileId).OrderByDescending(x => x.StartDate)
            .Select(x => new EducationDto(x.Id, x.Institution, x.Degree, x.FieldOfStudy, x.StartDate, x.EndDate)).ToListAsync(ct);
    }

    public async Task<EducationDto> AddEducationAsync(Guid userId, EducationRequest request, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        var item = new Education(profileId, request.Institution, request.Degree, request.FieldOfStudy, request.StartDate, request.EndDate);
        db.Educations.Add(item); await db.SaveChangesAsync(ct); return Map(item);
    }

    public async Task<EducationDto> UpdateEducationAsync(Guid userId, Guid id, EducationRequest request, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        var item = await db.Educations.SingleOrDefaultAsync(x => x.Id == id && x.ProfileId == profileId, ct) ?? throw AppException.NotFound();
        item.Update(request.Institution, request.Degree, request.FieldOfStudy, request.StartDate, request.EndDate);
        await db.SaveChangesAsync(ct); return Map(item);
    }

    public async Task DeleteEducationAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        var item = await db.Educations.SingleOrDefaultAsync(x => x.Id == id && x.ProfileId == profileId, ct) ?? throw AppException.NotFound();
        db.Educations.Remove(item); await db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<ExperienceDto>> GetExperienceAsync(Guid userId, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        return await db.Experiences.AsNoTracking().Where(x => x.ProfileId == profileId).OrderByDescending(x => x.StartDate)
            .Select(x => new ExperienceDto(x.Id, x.EmployerName, x.JobTitle, x.Description, x.StartDate, x.EndDate, x.IsCurrent)).ToListAsync(ct);
    }

    public async Task<ExperienceDto> AddExperienceAsync(Guid userId, ExperienceRequest request, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        var item = new Experience(profileId, request.EmployerName, request.JobTitle, request.Description, request.StartDate, request.EndDate, request.IsCurrent);
        db.Experiences.Add(item); await db.SaveChangesAsync(ct); return Map(item);
    }

    public async Task<ExperienceDto> UpdateExperienceAsync(Guid userId, Guid id, ExperienceRequest request, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        var item = await db.Experiences.SingleOrDefaultAsync(x => x.Id == id && x.ProfileId == profileId, ct) ?? throw AppException.NotFound();
        item.Update(request.EmployerName, request.JobTitle, request.Description, request.StartDate, request.EndDate, request.IsCurrent);
        await db.SaveChangesAsync(ct); return Map(item);
    }

    public async Task DeleteExperienceAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        var item = await db.Experiences.SingleOrDefaultAsync(x => x.Id == id && x.ProfileId == profileId, ct) ?? throw AppException.NotFound();
        db.Experiences.Remove(item); await db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<ProjectDto>> GetProjectsAsync(Guid userId, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        return await db.Projects.AsNoTracking().Where(x => x.ProfileId == profileId).OrderByDescending(x => x.CreatedAt)
            .Select(x => new ProjectDto(x.Id, x.Title, x.Description, x.Url)).ToListAsync(ct);
    }

    public async Task<ProjectDto> AddProjectAsync(Guid userId, ProjectRequest request, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        if (await db.Projects.CountAsync(x => x.ProfileId == profileId, ct) >= 30)
            throw AppException.BadRequest("too_many_projects", "يمكنك إضافة 30 مشروعًا كحد أقصى.");
        var item = new Project(profileId, request.Title, request.Description, request.Url);
        db.Projects.Add(item); await db.SaveChangesAsync(ct); return Map(item);
    }

    public async Task<ProjectDto> UpdateProjectAsync(Guid userId, Guid id, ProjectRequest request, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        var item = await db.Projects.SingleOrDefaultAsync(x => x.Id == id && x.ProfileId == profileId, ct) ?? throw AppException.NotFound();
        item.Update(request.Title, request.Description, request.Url);
        await db.SaveChangesAsync(ct); return Map(item);
    }

    public async Task DeleteProjectAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        var item = await db.Projects.SingleOrDefaultAsync(x => x.Id == id && x.ProfileId == profileId, ct) ?? throw AppException.NotFound();
        db.Projects.Remove(item); await db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<UserSkillDto>> GetSkillsAsync(Guid userId, CancellationToken ct)
    {
        var profileId = await ProfileId(userId, ct);
        return await db.UserSkills.AsNoTracking().Where(x => x.ProfileId == profileId).Include(x => x.Skill)
            .OrderBy(x => x.Skill!.Name).Select(x => new UserSkillDto(x.SkillId, x.Skill!.Name, x.Proficiency, x.YearsOfExperience)).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<UserSkillDto>> ReplaceSkillsAsync(Guid userId, IReadOnlyList<UserSkillRequest> requests, CancellationToken ct)
    {
        if (requests.Count > 50 || requests.Select(x => x.SkillId).Distinct().Count() != requests.Count)
            throw AppException.BadRequest("invalid_skills", "اختر حتى 50 مهارة، من دون تكرار.");
        var profileId = await ProfileId(userId, ct);
        var skillIds = requests.Select(x => x.SkillId).ToArray();
        if (skillIds.Length > 0 && await db.Skills.CountAsync(x => skillIds.Contains(x.Id) && x.IsActive, ct) != skillIds.Length)
            throw AppException.BadRequest("invalid_skills", "توجد مهارة غير متاحة.");
        var existing = await db.UserSkills.Where(x => x.ProfileId == profileId).ToListAsync(ct);
        db.UserSkills.RemoveRange(existing);
        db.UserSkills.AddRange(requests.Select(x => new UserSkill(profileId, x.SkillId, x.Proficiency, x.YearsOfExperience)));
        await db.SaveChangesAsync(ct);
        return await GetSkillsAsync(userId, ct);
    }

    private IQueryable<CareerBridge.Domain.Accounts.JobSeekerProfile> ProfileQuery(Guid userId) => db.JobSeekerProfiles.AsNoTracking().Where(x => x.UserId == userId).Include(x => x.University);
    private async Task<Guid> ProfileId(Guid userId, CancellationToken ct)
    {
        var id = await db.JobSeekerProfiles.AsNoTracking().Where(x => x.UserId == userId).Select(x => x.Id).SingleOrDefaultAsync(ct);
        return id == Guid.Empty ? throw AppException.NotFound("ملف الباحث غير موجود.") : id;
    }
    private static ProfileDto Map(CareerBridge.Domain.Accounts.JobSeekerProfile p, UserDto u) => new(p.Id, u.Email, u.FirstName, u.LastName,
        p.Headline, p.Summary, p.Location, p.UniversityId, p.University?.Name, p.UniversityStudentId, p.UniversityRecommendationsConsent,
        p.UniversityAffiliationStatus, p.UniversityRequestedAt, p.UniversityReviewedAt, p.UniversityReviewNote,
        p.UniversityReferralConsent, u.PhoneNumber);
    private static EducationDto Map(Education x) => new(x.Id, x.Institution, x.Degree, x.FieldOfStudy, x.StartDate, x.EndDate);
    private static ProjectDto Map(Project x) => new(x.Id, x.Title, x.Description, x.Url);
    private static ExperienceDto Map(Experience x) => new(x.Id, x.EmployerName, x.JobTitle, x.Description, x.StartDate, x.EndDate, x.IsCurrent);
}
