using System.Text.Json;
using CareerBridge.Application.Abstractions;
using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Domain;
using CareerBridge.Domain.Applications;
using CareerBridge.Domain.Companies;
using CareerBridge.Domain.Opportunities;
using CareerBridge.Domain.Universities;
using CareerBridge.Domain.Notifications;
using Microsoft.EntityFrameworkCore;

namespace CareerBridge.Application.Services;

public sealed class RecruiterService(IApplicationDbContext db, IIdentityGateway identity, IResumePdfGenerator pdfGenerator)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task<CompanyDto> MyCompanyAsync(Guid userId, CancellationToken ct) => Map(await CompanyAsync(userId, ct));

    public async Task<CompanyDto> UpdateCompanyAsync(Guid userId, CompanyRequest request, CancellationToken ct)
    {
        var company = await CompanyAsync(userId, ct);
        company.Update(request.Name, request.Location, request.Industry, request.Description, request.WebsiteUrl, request.ContactPhone);
        await db.SaveChangesAsync(ct);
        return Map(company);
    }

    public async Task<PageResult<JobListItemDto>> MyJobsAsync(Guid userId, int page, int pageSize, CancellationToken ct)
    {
        var company = await CompanyAsync(userId, ct);
        (page, pageSize) = PageRequest.Normalize(page, pageSize);
        var query = db.Jobs.AsNoTracking().Where(x => x.CompanyId == company.Id);
        var total = await query.CountAsync(ct);
        var rows = await query.Include(x => x.Company).Include(x => x.Category).Include(x => x.RequiredSkills).ThenInclude(x => x.Skill)
            .OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return new PageResult<JobListItemDto>(rows.Select(job => JobsService.ToListItem(job)).ToArray(), page, pageSize, total);
    }

    public async Task<RecruiterJobDto> GetJobAsync(Guid userId, Guid jobId, CancellationToken ct)
    {
        var company = await CompanyAsync(userId, ct);
        var job = await db.Jobs.AsNoTracking().Include(x => x.RequiredSkills)
            .SingleOrDefaultAsync(x => x.Id == jobId && x.CompanyId == company.Id, ct) ?? throw AppException.NotFound();
        return new RecruiterJobDto(job.Id, job.CategoryId, job.Title, job.Description, job.Location, job.OpportunityType, job.WorkMode,
            job.MinimumSalary, job.MaximumSalary, job.SalaryCurrency, job.ClosingAt, job.RequiredSkills.Select(x => x.SkillId).ToArray(), job.Status);
    }

    public async Task<JobListItemDto> CreateJobAsync(Guid userId, JobForm request, CancellationToken ct)
    {
        var company = await CompanyAsync(userId, ct);
        await ValidateSkillIds(request.SkillIds, ct);
        if (!await db.Categories.AnyAsync(x => x.Id == request.CategoryId && x.IsActive, ct)) throw AppException.BadRequest("invalid_category", "التصنيف غير متاح.");
        var job = new Job(company.Id, request.CategoryId, request.Title, request.Description, request.Location, request.Type,
            request.WorkMode, request.MinimumSalary, request.MaximumSalary, request.SalaryCurrency, request.ClosingAt, DateTimeOffset.UtcNow);
        db.Jobs.Add(job);
        db.JobSkills.AddRange(request.SkillIds.Distinct().Select(x => new JobSkill(job.Id, x)));
        await db.SaveChangesAsync(ct);
        return JobsService.ToListItem(await LoadJobAsync(job.Id, ct));
    }

    public async Task<JobListItemDto> UpdateJobAsync(Guid userId, Guid jobId, JobForm request, CancellationToken ct)
    {
        var company = await CompanyAsync(userId, ct);
        var job = await db.Jobs.Include(x => x.RequiredSkills).ThenInclude(x => x.Skill).Include(x => x.Category).Include(x => x.Company)
            .SingleOrDefaultAsync(x => x.Id == jobId && x.CompanyId == company.Id, ct) ?? throw AppException.NotFound();
        await ValidateSkillIds(request.SkillIds, ct);
        if (!await db.Categories.AnyAsync(x => x.Id == request.CategoryId && x.IsActive, ct)) throw AppException.BadRequest("invalid_category", "التصنيف غير متاح.");
        job.Update(request.CategoryId, request.Title, request.Description, request.Location, request.Type, request.WorkMode,
            request.MinimumSalary, request.MaximumSalary, request.SalaryCurrency, request.ClosingAt, DateTimeOffset.UtcNow);
        var requestedSkillIds = request.SkillIds.ToHashSet();
        var existingSkillIds = job.RequiredSkills.Select(x => x.SkillId).ToHashSet();
        db.JobSkills.RemoveRange(job.RequiredSkills.Where(x => !requestedSkillIds.Contains(x.SkillId)));
        db.JobSkills.AddRange(requestedSkillIds.Where(x => !existingSkillIds.Contains(x)).Select(x => new JobSkill(job.Id, x)));
        await db.SaveChangesAsync(ct);
        return JobsService.ToListItem(await LoadJobAsync(job.Id, ct));
    }

    public async Task SubmitJobAsync(Guid userId, Guid jobId, CancellationToken ct)
    {
        var company = await CompanyAsync(userId, ct);
        var job = await db.Jobs.SingleOrDefaultAsync(x => x.Id == jobId && x.CompanyId == company.Id, ct) ?? throw AppException.NotFound();
        job.SubmitForReview(company.ReviewStatus == ReviewStatus.Approved);
        await db.SaveChangesAsync(ct);
    }

    public async Task CloseJobAsync(Guid userId, Guid jobId, CancellationToken ct)
    {
        var company = await CompanyAsync(userId, ct);
        var job = await db.Jobs.SingleOrDefaultAsync(x => x.Id == jobId && x.CompanyId == company.Id, ct) ?? throw AppException.NotFound();
        job.Close(); await db.SaveChangesAsync(ct);
    }

    public async Task<PageResult<ApplicantDto>> ApplicantsAsync(Guid userId, Guid jobId, int page, int pageSize, ApplicationStatus? status, CancellationToken ct)
    {
        var company = await CompanyAsync(userId, ct);
        if (!await db.Jobs.AnyAsync(x => x.Id == jobId && x.CompanyId == company.Id, ct)) throw AppException.NotFound();
        (page, pageSize) = PageRequest.Normalize(page, pageSize);
        var query = db.JobApplications.AsNoTracking().Where(x => x.JobId == jobId);
        if (status is not null) query = query.Where(x => x.Status == status);
        var total = await query.CountAsync(ct);
        var rows = await query.Include(x => x.JobSeekerProfile).Include(x => x.Resume)
            .OrderByDescending(x => x.AppliedAt).ThenBy(x => x.Id).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        var users = await identity.GetByIdsAsync(rows.Select(x => x.JobSeekerProfile!.UserId).Distinct().ToArray(), ct);
        var userMap = users.ToDictionary(x => x.Id);
        var applicants = rows.Where(x => userMap.ContainsKey(x.JobSeekerProfile!.UserId)).Select(x =>
        {
            var person = userMap[x.JobSeekerProfile!.UserId];
            return new ApplicantDto(x.Id, x.ProfileId, person.FirstName, person.LastName, person.Email, x.JobSeekerProfile.Headline,
                x.JobSeekerProfile.Location, x.Status, x.AppliedAt, x.CoverLetter, x.ResumeId, x.Resume?.Title);
        }).ToArray();
        return new PageResult<ApplicantDto>(applicants, page, pageSize, total);
    }

    public async Task UpdateApplicationStatusAsync(Guid userId, Guid applicationId, ApplicationStatus next, CancellationToken ct)
    {
        if (next is not (ApplicationStatus.UnderReview or ApplicationStatus.Accepted or ApplicationStatus.Rejected))
            throw AppException.BadRequest("invalid_status", "مسؤول التوظيف يستطيع نقل الطلب إلى المراجعة أو القبول أو الرفض فقط.");
        var company = await CompanyAsync(userId, ct);
        var application = await db.JobApplications.Include(x => x.Job).Include(x => x.JobSeekerProfile)
            .SingleOrDefaultAsync(x => x.Id == applicationId && x.Job!.CompanyId == company.Id, ct) ?? throw AppException.NotFound();
        var now = DateTimeOffset.UtcNow;
        application.TransitionTo(next, now);
        var message = next switch
        {
            ApplicationStatus.UnderReview => "بدأت جهة العمل مراجعة طلبك.",
            ApplicationStatus.Accepted => "قبلت جهة العمل طلبك.",
            _ => "حدّثت جهة العمل حالة طلبك إلى مرفوض. راجع طلباتك لمتابعة الحالة."
        };
        db.UserNotifications.Add(new UserNotification(application.JobSeekerProfile!.UserId, NotificationType.ApplicationStatusChanged,
            "تحديث على طلب التقديم", message, "/seeker/applications", now));
        await db.SaveChangesAsync(ct);
    }

    public async Task<PageResult<RecruiterUniversityReferralDto>> UniversityReferralsAsync(Guid userId, int page, int pageSize,
        UniversityReferralStatus? status, CancellationToken ct)
    {
        var company = await CompanyAsync(userId, ct);
        (page, pageSize) = PageRequest.Normalize(page, pageSize);
        var query = db.UniversityStudentReferrals.AsNoTracking().Where(x => x.Job!.CompanyId == company.Id);
        if (status is not null) query = query.Where(x => x.Status == status);
        var total = await query.CountAsync(ct);
        var rows = await query.Include(x => x.Job).Include(x => x.Profile).ThenInclude(x => x!.Skills).ThenInclude(x => x.Skill)
            .Include(x => x.University).OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id)
            .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        var userMap = (await identity.GetByIdsAsync(rows.Select(x => x.Profile!.UserId).Distinct().ToArray(), ct)).ToDictionary(x => x.Id);
        var items = rows.Where(x => userMap.ContainsKey(x.Profile!.UserId)).Select(x =>
        {
            var student = userMap[x.Profile!.UserId];
            return new RecruiterUniversityReferralDto(x.Id, x.JobId, x.Job!.Title, x.ProfileId,
                $"{student.FirstName} {student.LastName}", student.Email, x.Profile.Headline, x.Profile.Location,
                x.Profile.Skills.Select(skill => skill.Skill!.Name).OrderBy(name => name).ToArray(),
                x.University!.Name, x.CreatedAt, x.Status);
        }).ToArray();
        return new PageResult<RecruiterUniversityReferralDto>(items, page, pageSize, total);
    }

    public async Task UpdateUniversityReferralAsync(Guid userId, Guid referralId, UniversityReferralUpdateRequest request, CancellationToken ct)
    {
        if (request.Reason?.Length > 500)
            throw AppException.BadRequest("invalid_referral_reason", "سبب القرار يجب ألا يتجاوز 500 حرف.");
        var company = await CompanyAsync(userId, ct);
        var referral = await db.UniversityStudentReferrals.Include(x => x.Job).ThenInclude(x => x!.Company).Include(x => x.Profile)
            .SingleOrDefaultAsync(x => x.Id == referralId && x.Job!.CompanyId == company.Id, ct) ?? throw AppException.NotFound();
        var now = DateTimeOffset.UtcNow;
        if (request.Accept)
        {
            if (referral.Job!.Status != JobStatus.Published || company.ReviewStatus != ReviewStatus.Approved ||
                referral.Job.ClosingAt is not null && referral.Job.ClosingAt <= now)
                throw AppException.Conflict("job_unavailable", "الفرصة لم تعد متاحة لإرسال دعوة المشاركة.");
        }
        referral.RecruiterRespond(request.Accept, request.Reason, now);
        db.UserNotifications.Add(new UserNotification(referral.Profile!.UserId, NotificationType.UniversityReferralDecision,
            request.Accept ? "دعوة للمشاركة من الشركة" : "تحديث على ترشيح الجامعة",
            request.Accept ? "وافقت الشركة على ترشيح الجامعة. راجع الدعوة واختر قبولها أو الاعتذار عنها." : "لم تعتمد الشركة ترشيح الجامعة لهذه الفرصة.",
            "/seeker/referrals", now));
        await db.SaveChangesAsync(ct);
    }

    public async Task<ApplicantProfileDto> ApplicantProfileAsync(Guid recruiterUserId, Guid applicationId, CancellationToken ct)
    {
        var company = await CompanyAsync(recruiterUserId, ct);
        // Only applications to this company's own jobs are reachable; anything else is a 404.
        var application = await db.JobApplications.AsNoTracking().Include(x => x.Job)
            .SingleOrDefaultAsync(x => x.Id == applicationId && x.Job!.CompanyId == company.Id, ct) ?? throw AppException.NotFound();
        var profile = await db.JobSeekerProfiles.AsNoTracking().SingleOrDefaultAsync(x => x.Id == application.ProfileId, ct) ?? throw AppException.NotFound();
        var person = (await identity.GetByIdsAsync([profile.UserId], ct)).FirstOrDefault() ?? throw AppException.NotFound();
        var education = await db.Educations.AsNoTracking().Where(x => x.ProfileId == profile.Id).OrderByDescending(x => x.StartDate)
            .Select(x => new EducationDto(x.Id, x.Institution, x.Degree, x.FieldOfStudy, x.StartDate, x.EndDate)).ToListAsync(ct);
        var experience = await db.Experiences.AsNoTracking().Where(x => x.ProfileId == profile.Id).OrderByDescending(x => x.StartDate)
            .Select(x => new ExperienceDto(x.Id, x.EmployerName, x.JobTitle, x.Description, x.StartDate, x.EndDate, x.IsCurrent)).ToListAsync(ct);
        var skills = await db.UserSkills.AsNoTracking().Where(x => x.ProfileId == profile.Id).Include(x => x.Skill).OrderBy(x => x.Skill!.Name)
            .Select(x => new UserSkillDto(x.SkillId, x.Skill!.Name, x.Proficiency, x.YearsOfExperience)).ToListAsync(ct);
        var projects = await db.Projects.AsNoTracking().Where(x => x.ProfileId == profile.Id).OrderByDescending(x => x.CreatedAt)
            .Select(x => new ProjectDto(x.Id, x.Title, x.Description, x.Url)).ToListAsync(ct);
        return new ApplicantProfileDto(application.Id, profile.Id, person.FirstName, person.LastName, person.Email, profile.Headline,
            profile.Summary, profile.Location, application.Status, application.AppliedAt, application.ResumeId, education, experience, skills, projects);
    }

    public async Task<(byte[] Content, string FileName)> ApplicantResumePdfAsync(Guid recruiterUserId, Guid applicationId, string language, CancellationToken ct)
    {
        var company = await CompanyAsync(recruiterUserId, ct);
        var application = await db.JobApplications.Include(x => x.Job).Include(x => x.Resume).Include(x => x.JobSeekerProfile)
            .SingleOrDefaultAsync(x => x.Id == applicationId && x.Job!.CompanyId == company.Id, ct) ?? throw AppException.NotFound();
        if (application.Resume is null || application.Resume.ProfileId != application.ProfileId)
            throw AppException.NotFound("لم يرفق المتقدم سيرة ذاتية بهذا الطلب.");
        var content = JsonSerializer.Deserialize<ResumeContent>(application.Resume.ContentJson, JsonOptions)
            ?? throw AppException.BadRequest("invalid_resume", "محتوى السيرة غير صالح.");
        var user = application.JobSeekerProfile is null ? null : await identity.GetByIdAsync(application.JobSeekerProfile.UserId, ct);
        var phone = !string.IsNullOrWhiteSpace(content.Phone) ? content.Phone : user?.PhoneNumber;
        var headline = !string.IsNullOrWhiteSpace(content.TargetRole) ? content.TargetRole : application.JobSeekerProfile?.Headline;
        var location = !string.IsNullOrWhiteSpace(content.Location) ? content.Location : application.JobSeekerProfile?.Location;
        var model = new ResumePdfModel(
            content.Name, content.Email, phone, content.Summary,
            content.Education, content.Experience, content.Skills,
            headline, location, content.LinkedInUrl, content.PortfolioUrl,
            content.FieldOfInterest, content.ExperienceLevel, content.KeyStrengths,
            content.TechnicalSkills, content.SoftSkills, content.ToolsAndTechnologies,
            content.Projects, content.Certifications, content.Languages);
        return (pdfGenerator.Generate(model, language == "en" ? "en" : "ar"), $"resume-{application.ProfileId:N}.pdf");
    }

    private async Task<Company> CompanyAsync(Guid userId, CancellationToken ct) =>
        await db.Companies.SingleOrDefaultAsync(x => x.OwnerUserId == userId, ct) ?? throw AppException.NotFound("ملف الشركة غير موجود.");

    private async Task<Job> LoadJobAsync(Guid id, CancellationToken ct) => await db.Jobs.AsNoTracking()
        .Include(x => x.Company).Include(x => x.Category).Include(x => x.RequiredSkills).ThenInclude(x => x.Skill)
        .SingleAsync(x => x.Id == id, ct);

    private async Task ValidateSkillIds(IReadOnlyList<Guid> ids, CancellationToken ct)
    {
        if (ids.Count > 50 || ids.Distinct().Count() != ids.Count) throw AppException.BadRequest("invalid_skills", "اختر حتى 50 مهارة من دون تكرار.");
        if (ids.Count > 0 && await db.Skills.CountAsync(x => ids.Contains(x.Id) && x.IsActive, ct) != ids.Count)
            throw AppException.BadRequest("invalid_skills", "توجد مهارة غير متاحة.");
    }

    private static CompanyDto Map(Company x) => new(x.Id, x.Name, x.Location, x.Industry, x.Description, x.WebsiteUrl, x.ReviewStatus.ToString(), x.ReviewReason, x.ContactPhone);
}
