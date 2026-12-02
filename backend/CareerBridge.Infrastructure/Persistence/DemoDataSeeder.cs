using System.Text.Json;
using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Domain;
using CareerBridge.Domain.Accounts;
using CareerBridge.Domain.Applications;
using CareerBridge.Domain.Companies;
using CareerBridge.Domain.Opportunities;
using CareerBridge.Domain.Universities;
using CareerBridge.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace CareerBridge.Infrastructure.Persistence;

public sealed class DemoDataSeeder(
    CareerBridgeDbContext db,
    UserManager<ApplicationUser> users,
    IConfiguration configuration,
    IHostEnvironment environment,
    ILogger<DemoDataSeeder> logger)
{
    private const string RecruiterEmail = "recruiter.demo@careerbridge.test";
    private const string UniversityEmail = "university.demo@careerbridge.test";
    private const string StudentEmail = "student.demo@careerbridge.test";
    private const string UniversitySlug = "career-bridge-demo";
    private const string SampleJobTitle = "محلل بيانات مبتدئ (فرصة تجريبية)";
    private const string DemoUniversityStudentId = "CB-DEMO-2026-001";

    public async Task SeedAsync(CancellationToken ct)
    {
        if (!environment.IsDevelopment() || !configuration.GetValue<bool>("DemoData:Enabled")) return;

        var password = configuration["DemoData:Password"];
        if (string.IsNullOrWhiteSpace(password))
            throw new InvalidOperationException("Set DemoData:Password when DemoData:Enabled is true in Development.");

        var recruiter = await EnsureUserAsync(RecruiterEmail, password, "مريم", "الشركة", CareerRoles.Recruiter);
        var universityRep = await EnsureUserAsync(UniversityEmail, password, "أحمد", "الجامعة", CareerRoles.UniversityRepresentative);
        var student = await EnsureUserAsync(StudentEmail, password, "أحمد", "علي", CareerRoles.JobSeeker);

        var university = await db.Universities.SingleOrDefaultAsync(x => x.Slug == UniversitySlug, ct);
        if (university is null)
        {
            university = new University("جامعة جسر التجريبية", "القاهرة", UniversitySlug);
            db.Universities.Add(university);
        }

        var repMapping = await db.UniversityRepresentatives.SingleOrDefaultAsync(x => x.UserId == universityRep.Id, ct);
        if (repMapping is null)
            db.UniversityRepresentatives.Add(new UniversityRepresentative(universityRep.Id, university.Id));
        else if (repMapping.UniversityId != university.Id)
            throw new InvalidOperationException("The demo university account is already assigned to a different university.");

        var company = await db.Companies.SingleOrDefaultAsync(x => x.OwnerUserId == recruiter.Id, ct);
        if (company is null)
        {
            company = new Company(recruiter.Id, "شركة جسر للتقنية (تجريبية)", "القاهرة", "تقنية المعلومات",
                "شركة وبيانات توظيف تجريبية للتعرّف على مسار حساب مسؤول التوظيف.", "https://careerbridge.test", DateTimeOffset.UtcNow);
            company.Decide(true, null);
            db.Companies.Add(company);
        }

        var category = await db.Categories.SingleOrDefaultAsync(x => x.Slug == "data-research", ct)
            ?? throw new InvalidOperationException("The starter data-research category must exist before demo data is seeded.");
        var sqlSkill = await db.Skills.SingleOrDefaultAsync(x => x.Name == "SQL", ct)
            ?? throw new InvalidOperationException("The starter SQL skill must exist before demo data is seeded.");
        var analysisSkill = await db.Skills.SingleOrDefaultAsync(x => x.Name == "تحليل البيانات / Data Analysis", ct)
            ?? throw new InvalidOperationException("The starter data analysis skill must exist before demo data is seeded.");

        var job = await db.Jobs.SingleOrDefaultAsync(x => x.CompanyId == company.Id && x.Title == SampleJobTitle, ct);
        if (job is null && company.ReviewStatus == ReviewStatus.Approved)
        {
            var now = DateTimeOffset.UtcNow;
            job = new Job(company.Id, category.Id, SampleJobTitle,
                "هذه فرصة منشورة ببيانات تجريبية لاستكشاف الموقع. المهام: إعداد تقارير بسيطة، مراجعة جودة البيانات، واستخدام SQL وأدوات التحليل. لا تمثل إعلان توظيف حقيقيًا.",
                "القاهرة", OpportunityType.Internship, WorkMode.Hybrid, 5000m, 8000m, "EGP", now.AddDays(30), now);
            job.SubmitForReview(company.ReviewStatus == ReviewStatus.Approved);
            job.Approve(now);
            db.Jobs.Add(job);
            db.JobSkills.Add(new JobSkill(job.Id, sqlSkill.Id));
            db.JobSkills.Add(new JobSkill(job.Id, analysisSkill.Id));
        }

        var profile = await db.JobSeekerProfiles.SingleOrDefaultAsync(x => x.UserId == student.Id, ct);
        var isNewStudentProfile = profile is null;
        if (profile is null)
        {
            profile = new JobSeekerProfile(student.Id, DateTimeOffset.UtcNow);
            profile.Update("طالب ومحلل بيانات مبتدئ", "ملف طالب تجريبي لاستكشاف التوصيات والتقديم على الفرص.", "القاهرة");
            db.JobSeekerProfiles.Add(profile);
        }
        if (isNewStudentProfile)
        {
            profile.RequestUniversity(university.Id, DemoUniversityStudentId, recommendationsConsent: true, referralConsent: true, DateTimeOffset.UtcNow);
            profile.ReviewUniversityAffiliation(approved: true, note: null, DateTimeOffset.UtcNow);
        }
        else if (profile.UniversityId == university.Id && profile.UniversityStudentId is null &&
            profile.UniversityRecommendationsConsent &&
            profile.UniversityAffiliationStatus is UniversityAffiliationStatus.Pending or UniversityAffiliationStatus.Approved)
        {
            var wasApproved = profile.UniversityAffiliationStatus == UniversityAffiliationStatus.Approved;
            profile.RequestUniversity(university.Id, DemoUniversityStudentId, profile.UniversityRecommendationsConsent,
                profile.UniversityReferralConsent, DateTimeOffset.UtcNow);
            if (wasApproved) profile.ReviewUniversityAffiliation(approved: true, note: null, DateTimeOffset.UtcNow);
        }

        if (!await db.UserSkills.AnyAsync(x => x.ProfileId == profile.Id && x.SkillId == sqlSkill.Id, ct))
            db.UserSkills.Add(new UserSkill(profile.Id, sqlSkill.Id, ProficiencyLevel.Intermediate, 1));
        if (!await db.UserSkills.AnyAsync(x => x.ProfileId == profile.Id && x.SkillId == analysisSkill.Id, ct))
            db.UserSkills.Add(new UserSkill(profile.Id, analysisSkill.Id, ProficiencyLevel.Beginner, 1));

        if (job is { Status: JobStatus.Published } &&
            !await db.UniversityRecommendations.AnyAsync(x => x.UniversityId == university.Id && x.JobId == job.Id, ct))
            db.UniversityRecommendations.Add(new UniversityRecommendation(university.Id, job.Id, universityRep.Id, DateTimeOffset.UtcNow));

        if (job is { Status: JobStatus.Published } &&
            !await db.JobApplications.AnyAsync(x => x.JobId == job.Id && x.ProfileId == profile.Id, ct))
        {
            const string resumeTitle = "سيرة أحمد التجريبية";
            const string previousResumeTitle = "سيرة سارة التجريبية";
            var resume = await db.Resumes.FirstOrDefaultAsync(x => x.ProfileId == profile.Id && (x.Title == resumeTitle || x.Title == previousResumeTitle), ct);
            if (resume is null)
            {
                var content = new ResumeContent("أحمد علي", StudentEmail, null,
                    "طالب مهتم بتحليل البيانات والتقارير.",
                    [new ResumeEducation("جامعة جسر التجريبية", "بكالوريوس", "نظم المعلومات", "2023 – الآن")],
                    [new ResumeExperience("مشروع جامعي تجريبي", "متدرب تحليل بيانات", "إعداد تقارير ولوحات متابعة تعليمية.", "2025 – 2026")],
                    ["SQL", "تحليل البيانات", "Excel"]);
                var isDefault = !await db.Resumes.AnyAsync(x => x.ProfileId == profile.Id && x.IsDefault, ct);
                resume = new Resume(profile.Id, resumeTitle, JsonSerializer.Serialize(content, new JsonSerializerOptions(JsonSerializerDefaults.Web)), isDefault);
                db.Resumes.Add(resume);
            }

            db.JobApplications.Add(new JobApplication(job.Id, profile.Id, resume.Id,
                "تقديم تجريبي لعرض مسار استقبال الطلبات في لوحة مسؤول التوظيف.", DateTimeOffset.UtcNow));
        }

        if (job is { Status: JobStatus.Published } && company.ReviewStatus == ReviewStatus.Approved &&
            (job.ClosingAt is null || job.ClosingAt > DateTimeOffset.UtcNow) &&
            !await db.SavedJobs.AnyAsync(x => x.ProfileId == profile.Id && x.JobId == job.Id, ct))
            db.SavedJobs.Add(new SavedJob(profile.Id, job.Id, DateTimeOffset.UtcNow));

        await db.SaveChangesAsync(ct);
        logger.LogInformation("Development demo accounts and sample workflows are ready: {RecruiterEmail}, {UniversityEmail}, {StudentEmail}.",
            RecruiterEmail, UniversityEmail, StudentEmail);
    }

    private async Task<ApplicationUser> EnsureUserAsync(string email, string password, string firstName, string lastName, string role)
    {
        var user = await users.FindByEmailAsync(email);
        if (user is null)
        {
            user = new ApplicationUser
            {
                Id = Guid.NewGuid(), Email = email, UserName = email, FirstName = firstName, LastName = lastName,
                EmailConfirmed = true, CreatedAt = DateTimeOffset.UtcNow, LockoutEnabled = true
            };
            var created = await users.CreateAsync(user, password);
            if (!created.Succeeded)
                throw new InvalidOperationException($"Could not create the {role} demo account. Check DemoData:Password against the Identity password policy.");
        }

        var existingRoles = await users.GetRolesAsync(user);
        if (existingRoles.Any(x => !string.Equals(x, role, StringComparison.Ordinal)))
            throw new InvalidOperationException($"The configured demo email {email} already has a different account role.");
        if (!existingRoles.Contains(role, StringComparer.Ordinal))
        {
            var assigned = await users.AddToRoleAsync(user, role);
            if (!assigned.Succeeded) throw new InvalidOperationException($"Could not assign the {role} role to its demo account.");
        }

        return user;
    }
}
