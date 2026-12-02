using CareerBridge.Application.Abstractions;
using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Domain.Accounts;
using CareerBridge.Domain.Applications;
using CareerBridge.Domain;
using CareerBridge.Domain.Opportunities;
using CareerBridge.Domain.Universities;
using CareerBridge.Domain.Notifications;
using Microsoft.EntityFrameworkCore;

namespace CareerBridge.Application.Services;

public sealed class UniversityService(IApplicationDbContext db, IIdentityGateway identity)
{
    public async Task<IReadOnlyList<UniversityDto>> PublicUniversitiesAsync(CancellationToken ct) => await db.Universities.AsNoTracking()
        .Where(x => x.IsActive).OrderBy(x => x.Name).Select(x => new UniversityDto(x.Id, x.Name, x.Location, x.Slug, x.IsActive, x.WebsiteUrl)).ToListAsync(ct);

    public async Task<UniversityDto> MyUniversityAsync(Guid userId, CancellationToken ct)
    {
        var universityId = await RepresentativeUniversityId(userId, ct);
        var x = await db.Universities.AsNoTracking().SingleOrDefaultAsync(u => u.Id == universityId, ct) ?? throw AppException.NotFound();
        return new UniversityDto(x.Id, x.Name, x.Location, x.Slug, x.IsActive, x.WebsiteUrl);
    }

    public async Task<PageResult<UniversityStudentDto>> StudentsAsync(Guid userId, UniversityAffiliationStatus? status,
        int page, int pageSize, CancellationToken ct)
    {
        var universityId = await RepresentativeUniversityId(userId, ct);
        if (status == UniversityAffiliationStatus.NotRequested)
            throw AppException.BadRequest("invalid_affiliation_status", "اختر طلبات المراجعة أو الطلاب المقبولين أو المرفوضين.");
        (page, pageSize) = PageRequest.Normalize(page, pageSize);

        var query = db.JobSeekerProfiles.AsNoTracking().Where(x => x.UniversityId == universityId && x.UniversityRecommendationsConsent);
        if (status is not null) query = query.Where(x => x.UniversityAffiliationStatus == status);
        var total = await query.CountAsync(ct);
        var rows = await query.Include(x => x.Skills).ThenInclude(x => x.Skill)
            .OrderByDescending(x => x.UniversityRequestedAt).ThenBy(x => x.Id)
            .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        var userMap = (await identity.GetByIdsAsync(rows.Select(x => x.UserId).ToArray(), ct)).ToDictionary(x => x.Id);
        var students = rows.Where(x => userMap.ContainsKey(x.UserId)).Select(x =>
        {
            var user = userMap[x.UserId];
            return new UniversityStudentDto(x.Id, user.FirstName, user.LastName, user.Email, x.Headline, x.Location,
                x.UniversityStudentId, x.UniversityAffiliationStatus, x.UniversityRequestedAt, x.UniversityReviewedAt, x.UniversityReviewNote,
                x.UniversityReferralConsent && !string.IsNullOrWhiteSpace(x.UniversityStudentId),
                x.Skills.Select(skill => skill.Skill!.Name).OrderBy(name => name).ToArray());
        }).ToArray();
        return new PageResult<UniversityStudentDto>(students, page, pageSize, total);
    }

    public async Task ReviewStudentAsync(Guid userId, Guid profileId, UniversityAffiliationReviewRequest request, CancellationToken ct)
    {
        if (request.Reason?.Length > 500)
            throw AppException.BadRequest("invalid_review_reason", "سبب الرفض يجب ألا يتجاوز 500 حرف.");
        var universityId = await RepresentativeUniversityId(userId, ct);
        var profile = await db.JobSeekerProfiles.SingleOrDefaultAsync(x => x.Id == profileId &&
            x.UniversityId == universityId && x.UniversityRecommendationsConsent, ct) ?? throw AppException.NotFound();
        if (request.Approve && string.IsNullOrWhiteSpace(profile.UniversityStudentId))
            throw AppException.Conflict("university_student_id_required", "أضف رقم الطالب الجامعي قبل اعتماد طلب الارتباط.");
        var now = DateTimeOffset.UtcNow;
        profile.ReviewUniversityAffiliation(request.Approve, request.Reason, now);
        db.UserNotifications.Add(new UserNotification(profile.UserId, NotificationType.AffiliationReviewed,
            "تمت مراجعة طلب الجامعة", request.Approve ? "اعتمدت الجامعة طلب ارتباط ملفك." : "لم تعتمد الجامعة طلب ارتباط ملفك. يمكنك مراجعة ملاحظة الجامعة من ملفك المهني.",
            "/seeker/profile", now));
        await db.SaveChangesAsync(ct);
    }

    public async Task RemoveStudentAsync(Guid userId, Guid profileId, CancellationToken ct)
    {
        var universityId = await RepresentativeUniversityId(userId, ct);
        var profile = await db.JobSeekerProfiles.SingleOrDefaultAsync(x => x.Id == profileId &&
            x.UniversityId == universityId && x.UniversityAffiliationStatus == UniversityAffiliationStatus.Approved, ct)
            ?? throw AppException.NotFound();

        profile.RemoveUniversityAffiliation();
        var now = DateTimeOffset.UtcNow;
        db.UserNotifications.Add(new UserNotification(profile.UserId, NotificationType.AffiliationRemoved,
            "تم إنهاء الارتباط الجامعي", "أزالت الجامعة ملفك من سجلها. أُوقفت موافقات الجامعة ويمكنك إرسال طلب ارتباط جديد من ملفك المهني.",
            "/seeker/profile", now));
        await db.SaveChangesAsync(ct);
    }

    public async Task<PageResult<UniversityRecommendationDto>> MyRecommendationsAsync(Guid userId, int page, int pageSize, CancellationToken ct)
    {
        var universityId = await RepresentativeUniversityId(userId, ct);
        (page, pageSize) = PageRequest.Normalize(page, pageSize);
        var now = DateTimeOffset.UtcNow;
        var query = db.UniversityRecommendations.AsNoTracking().Where(x => x.UniversityId == universityId &&
            x.Job!.Status == JobStatus.Published && x.Job.Company!.ReviewStatus == ReviewStatus.Approved && (x.Job.ClosingAt == null || x.Job.ClosingAt > now));
        var total = await query.CountAsync(ct);
        var rows = await query.Include(x => x.Job).ThenInclude(x => x!.Company).Include(x => x.University)
            .OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return new PageResult<UniversityRecommendationDto>(rows.Select(x => new UniversityRecommendationDto(x.Id, x.JobId,
            x.Job!.Title, x.Job.Company!.Name, x.CreatedAt, x.University!.Name)).ToArray(), page, pageSize, total);
    }

    public async Task<UniversityRecommendationDto> RecommendAsync(Guid userId, Guid jobId, CancellationToken ct)
    {
        var universityId = await RepresentativeUniversityId(userId, ct);
        var now = DateTimeOffset.UtcNow;
        var job = await JobsService.PublicJobs(db, now).Include(x => x.Company).SingleOrDefaultAsync(x => x.Id == jobId, ct)
            ?? throw AppException.NotFound("يمكن ترشيح الفرص المنشورة والمتاحة فقط.");
        if (await db.UniversityRecommendations.AnyAsync(x => x.UniversityId == universityId && x.JobId == jobId, ct))
            throw AppException.Conflict("already_recommended", "تم ترشيح هذه الفرصة لطلاب الجامعة بالفعل.");
        var recommendation = new UniversityRecommendation(universityId, job.Id, userId, now);
        db.UniversityRecommendations.Add(recommendation);
        await db.SaveChangesAsync(ct);
        var university = await db.Universities.AsNoTracking().SingleAsync(x => x.Id == universityId, ct);
        return new UniversityRecommendationDto(recommendation.Id, job.Id, job.Title, job.Company!.Name, now, university.Name);
    }

    public async Task DeleteRecommendationAsync(Guid userId, Guid id, CancellationToken ct)
    {
        var universityId = await RepresentativeUniversityId(userId, ct);
        var item = await db.UniversityRecommendations.SingleOrDefaultAsync(x => x.Id == id && x.UniversityId == universityId, ct) ?? throw AppException.NotFound();
        db.UniversityRecommendations.Remove(item); await db.SaveChangesAsync(ct);
    }

    public async Task<PageResult<UniversityReferralDto>> MyReferralsAsync(Guid userId, int page, int pageSize, CancellationToken ct)
    {
        var universityId = await RepresentativeUniversityId(userId, ct);
        (page, pageSize) = PageRequest.Normalize(page, pageSize);
        var query = db.UniversityStudentReferrals.AsNoTracking().Where(x => x.UniversityId == universityId);
        var total = await query.CountAsync(ct);
        var rows = await query.Include(x => x.Job).ThenInclude(x => x!.Company).Include(x => x.Profile)
            .OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id)
            .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        var userMap = (await identity.GetByIdsAsync(rows.Select(x => x.Profile!.UserId).Distinct().ToArray(), ct)).ToDictionary(x => x.Id);
        var items = rows.Where(x => userMap.ContainsKey(x.Profile!.UserId)).Select(x =>
        {
            var student = userMap[x.Profile!.UserId];
            return new UniversityReferralDto(x.Id, x.JobId, x.Job!.Title, x.Job.Company!.Name, x.ProfileId,
                $"{student.FirstName} {student.LastName}", x.Status, x.CreatedAt, x.RecruiterReviewedAt,
                x.RecruiterReason, x.StudentRespondedAt, x.ApplicationId);
        }).ToArray();
        return new PageResult<UniversityReferralDto>(items, page, pageSize, total);
    }

    public async Task<UniversityReferralDto> ReferStudentAsync(Guid userId, UniversityStudentReferralRequest request, CancellationToken ct)
    {
        var universityId = await RepresentativeUniversityId(userId, ct);
        var student = await db.JobSeekerProfiles.AsNoTracking().SingleOrDefaultAsync(x => x.Id == request.StudentProfileId &&
            x.UniversityId == universityId && x.UniversityStudentId != null && x.UniversityRecommendationsConsent &&
            x.UniversityAffiliationStatus == UniversityAffiliationStatus.Approved && x.UniversityReferralConsent, ct)
            ?? throw AppException.NotFound("الطالب غير متاح للترشيح أو لم يوافق على مشاركة ملفه مع الشركات.");
        var now = DateTimeOffset.UtcNow;
        var job = await JobsService.PublicJobs(db, now).Include(x => x.Company)
            .SingleOrDefaultAsync(x => x.Id == request.JobId, ct)
            ?? throw AppException.NotFound("يمكن ترشيح الطلاب للفرص المنشورة والمتاحة فقط.");
        if (await db.JobApplications.AnyAsync(x => x.JobId == job.Id && x.ProfileId == student.Id, ct))
            throw AppException.Conflict("already_applied", "هذا الطالب تقدم بالفعل لهذه الفرصة.");
        if (await db.UniversityStudentReferrals.AnyAsync(x => x.JobId == job.Id && x.ProfileId == student.Id, ct))
            throw AppException.Conflict("already_referred", "سبق ترشيح هذا الطالب لهذه الفرصة.");

        var referral = new UniversityStudentReferral(universityId, job.Id, student.Id, userId, now);
        db.UniversityStudentReferrals.Add(referral);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException) { throw AppException.Conflict("already_referred", "سبق ترشيح هذا الطالب لهذه الفرصة."); }

        var person = await identity.GetByIdAsync(student.UserId, ct) ?? throw AppException.NotFound();
        return new UniversityReferralDto(referral.Id, job.Id, job.Title, job.Company!.Name, student.Id,
            $"{person.FirstName} {person.LastName}", referral.Status, now, null, null, null, null);
    }

    public async Task<IReadOnlyList<UniversityRecommendationDto>> StudentFeedAsync(Guid userId, CancellationToken ct)
    {
        var profile = await db.JobSeekerProfiles.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == userId, ct) ?? throw AppException.NotFound();
        if (!profile.UniversityRecommendationsConsent || profile.UniversityId is null ||
            profile.UniversityAffiliationStatus != UniversityAffiliationStatus.Approved) return [];
        var now = DateTimeOffset.UtcNow;
        var rows = await db.UniversityRecommendations.AsNoTracking().Where(x => x.UniversityId == profile.UniversityId &&
            x.Job!.Status == JobStatus.Published && x.Job.Company!.ReviewStatus == ReviewStatus.Approved && (x.Job.ClosingAt == null || x.Job.ClosingAt > now))
            .Include(x => x.Job).ThenInclude(x => x!.Company).Include(x => x.University)
            .OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Take(100).ToListAsync(ct);
        return rows.Select(x => new UniversityRecommendationDto(x.Id, x.JobId, x.Job!.Title, x.Job.Company!.Name,
            x.CreatedAt, x.University!.Name)).ToArray();
    }

    public async Task<IReadOnlyList<StudentUniversityReferralDto>> StudentReferralsAsync(Guid userId, CancellationToken ct)
    {
        var profileId = await db.JobSeekerProfiles.AsNoTracking().Where(x => x.UserId == userId)
            .Select(x => x.Id).SingleOrDefaultAsync(ct);
        if (profileId == Guid.Empty) throw AppException.NotFound("ملف الباحث غير موجود.");
        var rows = await db.UniversityStudentReferrals.AsNoTracking().Where(x => x.ProfileId == profileId)
            .Include(x => x.Job).ThenInclude(x => x!.Company).Include(x => x.University)
            .OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Take(100).ToListAsync(ct);
        var now = DateTimeOffset.UtcNow;
        return rows.Select(x => new StudentUniversityReferralDto(x.Id, x.JobId, x.Job!.Title, x.Job.Company!.Name,
            x.University!.Name, x.CreatedAt, x.Status, x.RecruiterReason, x.ApplicationId,
            x.Job.Status == JobStatus.Published && x.Job.Company.ReviewStatus == ReviewStatus.Approved &&
            (x.Job.ClosingAt is null || x.Job.ClosingAt > now))).ToArray();
    }

    public async Task RespondToStudentReferralAsync(Guid userId, Guid referralId, StudentReferralResponseRequest request, CancellationToken ct)
    {
        var profileId = await db.JobSeekerProfiles.AsNoTracking().Where(x => x.UserId == userId)
            .Select(x => x.Id).SingleOrDefaultAsync(ct);
        if (profileId == Guid.Empty) throw AppException.NotFound("ملف الباحث غير موجود.");
        var referral = await db.UniversityStudentReferrals.Include(x => x.Job).ThenInclude(x => x!.Company)
            .SingleOrDefaultAsync(x => x.Id == referralId && x.ProfileId == profileId, ct) ?? throw AppException.NotFound();
        if (referral.Status != UniversityReferralStatus.PendingStudent)
            throw AppException.Conflict("referral_not_waiting", "لا يوجد طلب مشاركة بانتظار ردك.");

        var now = DateTimeOffset.UtcNow;
        if (!request.Accept)
        {
            referral.StudentRespond(false, null, now);
            await NotifyUniversityReferralResponseAsync(referral.UniversityId, false, now, ct);
            await db.SaveChangesAsync(ct);
            return;
        }

        var job = referral.Job!;
        if (job.Status != JobStatus.Published || job.Company?.ReviewStatus != ReviewStatus.Approved ||
            job.ClosingAt is not null && job.ClosingAt <= now)
            throw AppException.Conflict("job_unavailable", "الفرصة لم تعد متاحة لقبول الدعوة.");
        if (await db.JobApplications.AnyAsync(x => x.JobId == job.Id && x.ProfileId == profileId, ct))
            throw AppException.Conflict("already_applied", "لديك طلب بالفعل على هذه الفرصة. يمكنك رفض الدعوة أو متابعة طلبك الحالي.");
        if (request.ResumeId is not null && !await db.Resumes.AnyAsync(x => x.Id == request.ResumeId && x.ProfileId == profileId, ct))
            throw AppException.BadRequest("invalid_resume", "السيرة المختارة لا تخص حسابك.");

        var application = new JobApplication(job.Id, profileId, request.ResumeId,
            "تم قبول دعوة المشاركة الواردة من ترشيح الجامعة.", now);
        db.JobApplications.Add(application);
        db.UserNotifications.Add(new UserNotification(job.Company!.OwnerUserId, NotificationType.ApplicationReceived,
            "طلب تقديم جديد", $"أرسل متقدم طلبًا على فرصة «{job.Title}» بعد قبول دعوة الجامعة.",
            $"/recruiter/jobs/{job.Id}/applicants", now));
        referral.StudentRespond(true, application.Id, now);
        await NotifyUniversityReferralResponseAsync(referral.UniversityId, true, now, ct);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException) { throw AppException.Conflict("already_applied", "لديك طلب بالفعل على هذه الفرصة."); }
    }

    private async Task NotifyUniversityReferralResponseAsync(Guid universityId, bool accepted, DateTimeOffset now, CancellationToken ct)
    {
        var representativeIds = await db.UniversityRepresentatives.AsNoTracking().Where(x => x.UniversityId == universityId)
            .Select(x => x.UserId).ToArrayAsync(ct);
        foreach (var representativeId in representativeIds)
            db.UserNotifications.Add(new UserNotification(representativeId, NotificationType.UniversityReferralResponse,
                "رد الطالب على دعوة الشركة", accepted ? "قبل الطالب دعوة الشركة وأُنشئ طلب التقديم." : "اعتذر الطالب عن دعوة الشركة.", "/university", now));
    }

    private async Task<Guid> RepresentativeUniversityId(Guid userId, CancellationToken ct)
    {
        var id = await db.UniversityRepresentatives.AsNoTracking().Where(x => x.UserId == userId).Select(x => x.UniversityId).SingleOrDefaultAsync(ct);
        return id == Guid.Empty ? throw AppException.Forbidden("هذا الحساب غير مرتبط بجامعة.") : id;
    }
}
