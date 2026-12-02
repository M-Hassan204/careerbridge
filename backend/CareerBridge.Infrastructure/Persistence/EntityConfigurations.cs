using CareerBridge.Domain;
using CareerBridge.Domain.Accounts;
using CareerBridge.Domain.Applications;
using CareerBridge.Domain.Companies;
using CareerBridge.Domain.Opportunities;
using CareerBridge.Domain.Universities;
using CareerBridge.Domain.Notifications;
using CareerBridge.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CareerBridge.Infrastructure.Persistence;

internal sealed class JobSeekerProfileConfiguration : IEntityTypeConfiguration<JobSeekerProfile>
{
    public void Configure(EntityTypeBuilder<JobSeekerProfile> b)
    {
        b.ToTable("JobSeekerProfiles"); b.HasKey(x => x.Id); b.HasIndex(x => x.UserId).IsUnique();
        b.Property(x => x.Headline).HasMaxLength(120); b.Property(x => x.Summary).HasMaxLength(2000); b.Property(x => x.Location).HasMaxLength(120);
        b.Property(x => x.UniversityStudentId).HasMaxLength(80);
        b.Property(x => x.Gender).HasConversion<string>().HasMaxLength(10);

        b.HasIndex(x => new { x.UniversityId, x.UniversityStudentId }).IsUnique()
            .HasFilter("[UniversityId] IS NOT NULL AND [UniversityStudentId] IS NOT NULL");
        b.Property(x => x.UniversityAffiliationStatus).HasConversion<string>().HasMaxLength(24).HasDefaultValue(UniversityAffiliationStatus.NotRequested);
        b.Property(x => x.UniversityReviewNote).HasMaxLength(500);
        b.Property(x => x.CreatedAt).HasColumnType("datetimeoffset");
        b.HasOne<ApplicationUser>().WithOne().HasForeignKey<JobSeekerProfile>(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.University).WithMany().HasForeignKey(x => x.UniversityId).OnDelete(DeleteBehavior.SetNull);
    }
}

internal sealed class CompanyConfiguration : IEntityTypeConfiguration<Company>
{
    public void Configure(EntityTypeBuilder<Company> b)
    {
        b.ToTable("Companies"); b.HasKey(x => x.Id); b.HasIndex(x => x.OwnerUserId).IsUnique(); b.HasIndex(x => x.Name);
        b.Property(x => x.Name).HasMaxLength(160).IsRequired(); b.Property(x => x.Location).HasMaxLength(120).IsRequired();
        b.Property(x => x.Industry).HasMaxLength(100).IsRequired(); b.Property(x => x.Description).HasMaxLength(2000).IsRequired();
        b.Property(x => x.WebsiteUrl).HasMaxLength(300); b.Property(x => x.ContactPhone).HasMaxLength(40); b.Property(x => x.ReviewStatus).HasConversion<string>().HasMaxLength(20);
        b.Property(x => x.ReviewReason).HasMaxLength(500); b.Property(x => x.CreatedAt).HasColumnType("datetimeoffset");
        b.HasOne<ApplicationUser>().WithOne().HasForeignKey<Company>(x => x.OwnerUserId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class CategoryConfiguration : IEntityTypeConfiguration<Category>
{
    public void Configure(EntityTypeBuilder<Category> b)
    {
        b.ToTable("Categories"); b.HasKey(x => x.Id); b.Property(x => x.Name).HasMaxLength(100).IsRequired();
        b.Property(x => x.Slug).HasMaxLength(120).IsRequired(); b.HasIndex(x => x.Slug).IsUnique();
    }
}

internal sealed class SkillConfiguration : IEntityTypeConfiguration<Skill>
{
    public void Configure(EntityTypeBuilder<Skill> b)
    {
        b.ToTable("Skills");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).HasMaxLength(80).IsRequired();
        b.HasIndex(x => new { x.CategoryId, x.Name }).IsUnique();
        b.HasIndex(x => x.CategoryId);

        b.HasOne(x => x.Category)
            .WithMany()
            .HasForeignKey(x => x.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class UserSkillConfiguration : IEntityTypeConfiguration<UserSkill>
{
    public void Configure(EntityTypeBuilder<UserSkill> b)
    {
        b.ToTable("UserSkills"); b.HasKey(x => new { x.ProfileId, x.SkillId });
        b.Property(x => x.Proficiency).HasConversion<string>().HasMaxLength(20); b.Property(x => x.YearsOfExperience).HasPrecision(4, 1);
        b.ToTable(t => t.HasCheckConstraint("CK_UserSkills_Years", "[YearsOfExperience] >= 0 AND [YearsOfExperience] <= 80"));
        b.HasOne<JobSeekerProfile>().WithMany(x => x.Skills).HasForeignKey(x => x.ProfileId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.Skill).WithMany().HasForeignKey(x => x.SkillId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class JobSkillConfiguration : IEntityTypeConfiguration<JobSkill>
{
    public void Configure(EntityTypeBuilder<JobSkill> b)
    {
        b.ToTable("JobSkills"); b.HasKey(x => new { x.JobId, x.SkillId });
        b.HasOne<Job>().WithMany(x => x.RequiredSkills).HasForeignKey(x => x.JobId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.Skill).WithMany().HasForeignKey(x => x.SkillId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class JobConfiguration : IEntityTypeConfiguration<Job>
{
    public void Configure(EntityTypeBuilder<Job> b)
    {
        b.ToTable("Jobs", t => t.HasCheckConstraint("CK_Jobs_SalaryRange", "[MinimumSalary] IS NULL OR [MaximumSalary] IS NULL OR [MinimumSalary] <= [MaximumSalary]"));
        b.HasKey(x => x.Id); b.Property(x => x.Title).HasMaxLength(160).IsRequired(); b.Property(x => x.Description).HasMaxLength(5000).IsRequired();
        b.Property(x => x.Location).HasMaxLength(120).IsRequired(); b.Property(x => x.OpportunityType).HasConversion<string>().HasMaxLength(20);
        b.Property(x => x.WorkMode).HasConversion<string>().HasMaxLength(20); b.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
        b.Property(x => x.SalaryCurrency).HasMaxLength(3).IsRequired(); b.Property(x => x.MinimumSalary).HasPrecision(12, 2); b.Property(x => x.MaximumSalary).HasPrecision(12, 2);
        b.Property(x => x.CreatedAt).HasColumnType("datetimeoffset"); b.Property(x => x.PublishedAt).HasColumnType("datetimeoffset");
        b.Property(x => x.ClosingAt).HasColumnType("datetimeoffset"); b.Property(x => x.ReviewReason).HasMaxLength(500); b.Property(x => x.RowVersion).IsRowVersion();
        b.HasIndex(x => new { x.Status, x.CategoryId, x.Location }); b.HasIndex(x => new { x.CompanyId, x.Status });
        b.HasOne(x => x.Company).WithMany(x => x.Jobs).HasForeignKey(x => x.CompanyId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class EducationConfiguration : IEntityTypeConfiguration<Education>
{
    public void Configure(EntityTypeBuilder<Education> b)
    {
        b.ToTable("Educations"); b.HasKey(x => x.Id); b.Property(x => x.Institution).HasMaxLength(160).IsRequired();
        b.Property(x => x.Degree).HasMaxLength(120).IsRequired(); b.Property(x => x.FieldOfStudy).HasMaxLength(120).IsRequired();
        b.Property(x => x.StartDate).HasColumnType("date"); b.Property(x => x.EndDate).HasColumnType("date"); b.HasIndex(x => x.ProfileId);
        b.HasOne<JobSeekerProfile>().WithMany(x => x.Educations).HasForeignKey(x => x.ProfileId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class ExperienceConfiguration : IEntityTypeConfiguration<Experience>
{
    public void Configure(EntityTypeBuilder<Experience> b)
    {
        b.ToTable("Experiences"); b.HasKey(x => x.Id); b.Property(x => x.EmployerName).HasMaxLength(160).IsRequired();
        b.Property(x => x.JobTitle).HasMaxLength(120).IsRequired(); b.Property(x => x.Description).HasMaxLength(2000).IsRequired();
        b.Property(x => x.StartDate).HasColumnType("date"); b.Property(x => x.EndDate).HasColumnType("date"); b.HasIndex(x => x.ProfileId);
        b.HasOne<JobSeekerProfile>().WithMany(x => x.Experiences).HasForeignKey(x => x.ProfileId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class ProjectConfiguration : IEntityTypeConfiguration<Project>
{
    public void Configure(EntityTypeBuilder<Project> b)
    {
        b.ToTable("Projects"); b.HasKey(x => x.Id); b.Property(x => x.Title).HasMaxLength(160).IsRequired();
        b.Property(x => x.Description).HasMaxLength(2000).IsRequired(); b.Property(x => x.Url).HasMaxLength(300);
        b.Property(x => x.CreatedAt).HasColumnType("datetimeoffset"); b.HasIndex(x => x.ProfileId);
        b.HasOne<JobSeekerProfile>().WithMany(x => x.Projects).HasForeignKey(x => x.ProfileId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class ResumeConfiguration : IEntityTypeConfiguration<Resume>
{
    public void Configure(EntityTypeBuilder<Resume> b)
    {
        b.ToTable("Resumes"); b.HasKey(x => x.Id); b.Property(x => x.Title).HasMaxLength(120).IsRequired();
        b.Property(x => x.ContentJson).HasMaxLength(20000).IsRequired(); b.Property(x => x.PdfStorageKey).HasMaxLength(260);
        b.Property(x => x.UpdatedAt).HasColumnType("datetimeoffset"); b.HasIndex(x => x.ProfileId);
        b.HasIndex(x => x.ProfileId).IsUnique().HasFilter("[IsDefault] = 1");
        b.HasOne<JobSeekerProfile>().WithMany(x => x.Resumes).HasForeignKey(x => x.ProfileId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class JobApplicationConfiguration : IEntityTypeConfiguration<JobApplication>
{
    public void Configure(EntityTypeBuilder<JobApplication> b)
    {
        b.ToTable("JobApplications"); b.HasKey(x => x.Id); b.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
        b.Property(x => x.CoverLetter).HasMaxLength(3000); b.Property(x => x.AppliedAt).HasColumnType("datetimeoffset");
        b.Property(x => x.UpdatedAt).HasColumnType("datetimeoffset"); b.Property(x => x.RowVersion).IsRowVersion();
        b.HasIndex(x => new { x.JobId, x.ProfileId }).IsUnique(); b.HasIndex(x => new { x.ProfileId, x.Status });
        b.HasOne(x => x.Job).WithMany().HasForeignKey(x => x.JobId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.JobSeekerProfile).WithMany().HasForeignKey(x => x.ProfileId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Resume).WithMany().HasForeignKey(x => x.ResumeId).OnDelete(DeleteBehavior.SetNull);
    }
}

internal sealed class SavedJobConfiguration : IEntityTypeConfiguration<SavedJob>
{
    public void Configure(EntityTypeBuilder<SavedJob> b)
    {
        b.ToTable("SavedJobs"); b.HasKey(x => new { x.ProfileId, x.JobId });
        b.Property(x => x.SavedAt).HasColumnType("datetimeoffset");
        b.HasIndex(x => new { x.ProfileId, x.SavedAt, x.JobId });
        b.HasOne(x => x.Profile).WithMany().HasForeignKey(x => x.ProfileId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.Job).WithMany().HasForeignKey(x => x.JobId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class UserNotificationConfiguration : IEntityTypeConfiguration<UserNotification>
{
    public void Configure(EntityTypeBuilder<UserNotification> b)
    {
        b.ToTable("UserNotifications"); b.HasKey(x => x.Id);
        b.Property(x => x.Type).HasConversion<string>().HasMaxLength(40).IsRequired();
        b.Property(x => x.Title).HasMaxLength(160).IsRequired();
        b.Property(x => x.Message).HasMaxLength(500).IsRequired();
        b.Property(x => x.Path).HasMaxLength(240).IsRequired();
        b.Property(x => x.CreatedAt).HasColumnType("datetimeoffset");
        b.Property(x => x.ReadAt).HasColumnType("datetimeoffset");
        b.HasIndex(x => new { x.UserId, x.CreatedAt, x.Id });
        b.HasIndex(x => new { x.UserId, x.ReadAt });
        b.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class UniversityConfiguration : IEntityTypeConfiguration<University>
{
    public void Configure(EntityTypeBuilder<University> b)
    {
        b.ToTable("Universities"); b.HasKey(x => x.Id); b.Property(x => x.Name).HasMaxLength(160).IsRequired();
        b.Property(x => x.Location).HasMaxLength(120).IsRequired(); b.Property(x => x.Slug).HasMaxLength(160).IsRequired();
        b.Property(x => x.WebsiteUrl).HasMaxLength(500);
        b.HasIndex(x => x.Slug).IsUnique(); b.HasIndex(x => x.Name).IsUnique();
    }
}

internal sealed class UniversityRepresentativeConfiguration : IEntityTypeConfiguration<UniversityRepresentative>
{
    public void Configure(EntityTypeBuilder<UniversityRepresentative> b)
    {
        b.ToTable("UniversityRepresentatives"); b.HasKey(x => x.UserId); b.Property(x => x.CreatedAt).HasColumnType("datetimeoffset");
        b.HasIndex(x => x.UniversityId); b.HasOne<ApplicationUser>().WithOne().HasForeignKey<UniversityRepresentative>(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne<University>().WithMany().HasForeignKey(x => x.UniversityId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class UniversityRecommendationConfiguration : IEntityTypeConfiguration<UniversityRecommendation>
{
    public void Configure(EntityTypeBuilder<UniversityRecommendation> b)
    {
        b.ToTable("UniversityRecommendations"); b.HasKey(x => x.Id); b.Property(x => x.CreatedAt).HasColumnType("datetimeoffset");
        b.HasIndex(x => new { x.UniversityId, x.JobId }).IsUnique(); b.HasIndex(x => new { x.UniversityId, x.CreatedAt });
        b.HasOne(x => x.University).WithMany().HasForeignKey(x => x.UniversityId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Job).WithMany().HasForeignKey(x => x.JobId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.CreatedByUserId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class UniversityStudentReferralConfiguration : IEntityTypeConfiguration<UniversityStudentReferral>
{
    public void Configure(EntityTypeBuilder<UniversityStudentReferral> b)
    {
        b.ToTable("UniversityStudentReferrals"); b.HasKey(x => x.Id);
        b.Property(x => x.Status).HasConversion<string>().HasMaxLength(24).IsRequired();
        b.Property(x => x.CreatedAt).HasColumnType("datetimeoffset");
        b.Property(x => x.RecruiterReviewedAt).HasColumnType("datetimeoffset");
        b.Property(x => x.StudentRespondedAt).HasColumnType("datetimeoffset");
        b.Property(x => x.RecruiterReason).HasMaxLength(500);
        b.HasIndex(x => new { x.JobId, x.ProfileId }).IsUnique();
        b.HasIndex(x => new { x.UniversityId, x.Status, x.CreatedAt });
        b.HasIndex(x => x.ApplicationId).IsUnique().HasFilter("[ApplicationId] IS NOT NULL");
        b.HasOne(x => x.University).WithMany().HasForeignKey(x => x.UniversityId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Job).WithMany().HasForeignKey(x => x.JobId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Profile).WithMany().HasForeignKey(x => x.ProfileId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<ApplicationUser>().WithMany().HasForeignKey(x => x.CreatedByUserId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<JobApplication>().WithMany().HasForeignKey(x => x.ApplicationId).OnDelete(DeleteBehavior.SetNull);
    }
}
