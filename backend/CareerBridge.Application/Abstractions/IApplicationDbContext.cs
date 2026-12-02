using CareerBridge.Domain.Accounts;
using CareerBridge.Domain.Applications;
using CareerBridge.Domain.Companies;
using CareerBridge.Domain.Opportunities;
using CareerBridge.Domain.Universities;
using CareerBridge.Domain.Notifications;
using Microsoft.EntityFrameworkCore;

namespace CareerBridge.Application.Abstractions;

public interface IApplicationDbContext
{
    DbSet<JobSeekerProfile> JobSeekerProfiles { get; }
    DbSet<Company> Companies { get; }
    DbSet<Job> Jobs { get; }
    DbSet<Category> Categories { get; }
    DbSet<Skill> Skills { get; }
    DbSet<UserSkill> UserSkills { get; }
    DbSet<JobSkill> JobSkills { get; }
    DbSet<Education> Educations { get; }
    DbSet<Experience> Experiences { get; }
    DbSet<Project> Projects { get; }
    DbSet<Resume> Resumes { get; }
    DbSet<JobApplication> JobApplications { get; }
    DbSet<SavedJob> SavedJobs { get; }
    DbSet<UserNotification> UserNotifications { get; }
    DbSet<University> Universities { get; }
    DbSet<UniversityRepresentative> UniversityRepresentatives { get; }
    DbSet<UniversityRecommendation> UniversityRecommendations { get; }
    DbSet<UniversityStudentReferral> UniversityStudentReferrals { get; }
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
