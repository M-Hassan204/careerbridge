using CareerBridge.Domain;

namespace CareerBridge.Application.Contracts;

public sealed record UserDto(Guid Id, string Email, string FirstName, string LastName, IReadOnlyList<string> Roles, bool IsSuspended = false, string? PhoneNumber = null);
public sealed record AccountDetailsDto(Guid Id, string Email, string FirstName, string LastName, string? PhoneNumber);
public sealed record UpdateAccountRequest(string FirstName, string LastName, string? PhoneNumber, string CurrentPassword);
public sealed record ChangePasswordRequest(string CurrentPassword, string NewPassword, string ConfirmNewPassword);
public sealed record UserSummaryDto(Guid Id, string Email, string FirstName, string LastName, bool IsSuspended, IReadOnlyList<string> Roles);
public sealed record RegisterJobSeekerRequest(string Email, string Password, string FirstName, string LastName, Gender? Gender = null);
public sealed record RegisterRecruiterRequest(string Email, string Password, string FirstName, string LastName,
    string CompanyName, string CompanyLocation, string Industry, string CompanyDescription, string? WebsiteUrl, string? ContactPhone = null);
public sealed record LoginRequest(string Email, string Password);
public sealed record LoginResponse(UserDto User);

public sealed record PageResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount);
public sealed record NotificationDto(Guid Id, NotificationType Type, string Title, string Message, string Path, DateTimeOffset CreatedAt, DateTimeOffset? ReadAt);
public sealed record NotificationInboxDto(IReadOnlyList<NotificationDto> Items, int Page, int PageSize, int TotalCount, int UnreadCount);
public sealed record JobSearchQuery(string? Search, Guid? CategoryId, string? Location, OpportunityType? Type, WorkMode? WorkMode, Guid? SkillId, int Page = 1, int PageSize = 12);
public sealed record JobListItemDto(Guid Id, string Title, string CompanyName, string Location, string CategoryName,
    OpportunityType Type, WorkMode WorkMode, decimal? MinimumSalary, decimal? MaximumSalary, string Currency,
    DateTimeOffset? ClosingAt, DateTimeOffset? PublishedAt, IReadOnlyList<string> Skills, JobStatus Status, string? ReviewReason, bool IsSaved = false);
public sealed record JobDetailsDto(Guid Id, string Title, string Description, string CompanyName, string CompanyLocation,
    string? CompanyWebsite, string Industry, string Location, string CategoryName, OpportunityType Type, WorkMode WorkMode,
    decimal? MinimumSalary, decimal? MaximumSalary, string Currency, DateTimeOffset? ClosingAt, DateTimeOffset? PublishedAt,
    IReadOnlyList<string> Skills, bool IsSaved = false);
public sealed record SavedJobDto(Guid JobId, DateTimeOffset SavedAt, bool IsAvailable, JobListItemDto? Job);
public sealed record JobForm(Guid CategoryId, string Title, string Description, string Location, OpportunityType Type, WorkMode WorkMode,
    decimal? MinimumSalary, decimal? MaximumSalary, string SalaryCurrency, DateTimeOffset? ClosingAt, IReadOnlyList<Guid> SkillIds);
public sealed record RecruiterJobDto(Guid Id, Guid CategoryId, string Title, string Description, string Location, OpportunityType Type,
    WorkMode WorkMode, decimal? MinimumSalary, decimal? MaximumSalary, string SalaryCurrency, DateTimeOffset? ClosingAt,
    IReadOnlyList<Guid> SkillIds, JobStatus Status);
public sealed record JobReviewDto(Guid Id, string Title, string Description, string CompanyName, string CompanyLocation,
    string CompanyReviewStatus, string? CompanyReviewReason, string Location, string CategoryName, OpportunityType Type,
    WorkMode WorkMode, decimal? MinimumSalary, decimal? MaximumSalary, string Currency, DateTimeOffset? ClosingAt,
    IReadOnlyList<string> Skills);

public sealed record ProfileDto(Guid Id, string Email, string FirstName, string LastName, string? Headline, string? Summary,
    string? Location, Guid? UniversityId, string? UniversityName, string? UniversityStudentId, bool UniversityRecommendationsConsent,
    UniversityAffiliationStatus UniversityAffiliationStatus, DateTimeOffset? UniversityRequestedAt,
    DateTimeOffset? UniversityReviewedAt, string? UniversityReviewNote, bool UniversityReferralConsent, string? PhoneNumber = null);
public sealed record ProfileUpdateRequest(string? Headline, string? Summary, string? Location, Guid? UniversityId,
    bool UniversityRecommendationsConsent, bool UniversityReferralConsent = false, string? UniversityStudentId = null);
public sealed record EducationRequest(string Institution, string Degree, string FieldOfStudy, DateOnly StartDate, DateOnly? EndDate);
public sealed record EducationDto(Guid Id, string Institution, string Degree, string FieldOfStudy, DateOnly StartDate, DateOnly? EndDate);
public sealed record ExperienceRequest(string EmployerName, string JobTitle, string Description, DateOnly StartDate, DateOnly? EndDate, bool IsCurrent);
public sealed record ExperienceDto(Guid Id, string EmployerName, string JobTitle, string Description, DateOnly StartDate, DateOnly? EndDate, bool IsCurrent);
public sealed record ProjectRequest(string Title, string Description, string? Url);
public sealed record ProjectDto(Guid Id, string Title, string Description, string? Url);
public sealed record ApplicantProfileDto(Guid ApplicationId, Guid ProfileId, string FirstName, string LastName, string Email,
    string? Headline, string? Summary, string? Location, ApplicationStatus Status, DateTimeOffset AppliedAt, Guid? ResumeId,
    IReadOnlyList<EducationDto> Education, IReadOnlyList<ExperienceDto> Experience, IReadOnlyList<UserSkillDto> Skills,
    IReadOnlyList<ProjectDto> Projects);
public sealed record UserSkillRequest(Guid SkillId, ProficiencyLevel Proficiency, decimal YearsOfExperience);
public sealed record UserSkillDto(Guid SkillId, string Name, ProficiencyLevel Proficiency, decimal YearsOfExperience);
public sealed record SkillDto(Guid Id, string Name, Guid CategoryId, bool IsActive = true, string CategorySlug = "");
public sealed record CategoryDto(Guid Id, string Name, string Slug, bool IsActive = true);

public sealed record ResumeEducation(string Institution, string Degree, string FieldOfStudy, string Period, string? Gpa = null);
public sealed record ResumeExperience(string Employer, string JobTitle, string Description, string Period,
    string? EmploymentType = null, string? Achievements = null);
public sealed record ResumeProject(string Name, string? Description = null, string? Technologies = null,
    string? Role = null, string? Link = null);
public sealed record ResumeCertification(string Name, string? Issuer = null, string? IssueDate = null,
    string? CredentialUrl = null);
public sealed record ResumeLanguage(string Name, string? Proficiency = null);
public sealed record ResumeContent(string Name, string Email, string? Phone, string? Summary,
    IReadOnlyList<ResumeEducation> Education, IReadOnlyList<ResumeExperience> Experience, IReadOnlyList<string> Skills,
    string? Location = null, string? LinkedInUrl = null, string? PortfolioUrl = null,
    string? TargetRole = null, string? FieldOfInterest = null, string? ExperienceLevel = null, string? KeyStrengths = null,
    IReadOnlyList<string>? TechnicalSkills = null, IReadOnlyList<string>? SoftSkills = null,
    IReadOnlyList<string>? ToolsAndTechnologies = null, IReadOnlyList<ResumeProject>? Projects = null,
    IReadOnlyList<ResumeCertification>? Certifications = null, IReadOnlyList<ResumeLanguage>? Languages = null);
public sealed record ResumeRequest(string Title, ResumeContent Content, bool IsDefault);
public sealed record ResumeDto(Guid Id, string Title, ResumeContent Content, bool IsDefault, DateTimeOffset UpdatedAt);
public sealed record ApplicationRequest(Guid JobId, Guid? ResumeId, string? CoverLetter);
public sealed record ApplicationStatusRequest(ApplicationStatus Status);
public sealed record ApplicationDto(Guid Id, Guid JobId, string JobTitle, string CompanyName, ApplicationStatus Status,
    DateTimeOffset AppliedAt, DateTimeOffset UpdatedAt, string? CoverLetter, Guid? ResumeId);
public sealed record ApplicantDto(Guid Id, Guid ProfileId, string FirstName, string LastName, string Email, string? Headline,
    string? Location, ApplicationStatus Status, DateTimeOffset AppliedAt, string? CoverLetter, Guid? ResumeId, string? ResumeTitle);
public sealed record RecommendationDto(JobListItemDto Job, int? Score, IReadOnlyList<string> MatchedSkills, IReadOnlyList<string> MissingSkills);

public sealed record CompanyRequest(string Name, string Location, string Industry, string Description, string? WebsiteUrl, string? ContactPhone = null);
public sealed record CompanyDto(Guid Id, string Name, string Location, string Industry, string Description, string? WebsiteUrl,
    string ReviewStatus, string? ReviewReason, string? ContactPhone = null);
public sealed record ReviewRequest(bool Approve, string? Reason);
public sealed record UniversityRequest(string Name, string Location, string? WebsiteUrl, bool IsActive = true);
public sealed record UniversityDto(Guid Id, string Name, string Location, string Slug, bool IsActive, string? WebsiteUrl = null);
public sealed record UniversityRepresentativeRequest(string Email, string Password, string FirstName, string LastName, Guid UniversityId);
public sealed record UniversityRecommendationRequest(Guid JobId);
public sealed record UniversityRecommendationDto(Guid Id, Guid JobId, string JobTitle, string CompanyName,
    DateTimeOffset RecommendedAt, string UniversityName);
public sealed record UniversityStudentDto(Guid ProfileId, string FirstName, string LastName, string Email, string? Headline,
    string? Location, string? UniversityStudentId, UniversityAffiliationStatus AffiliationStatus, DateTimeOffset? RequestedAt, DateTimeOffset? ReviewedAt,
    string? ReviewNote, bool CanReceiveReferral, IReadOnlyList<string> Skills);
public sealed record UniversityAffiliationReviewRequest(bool Approve, string? Reason);
public sealed record UniversityStudentReferralRequest(Guid StudentProfileId, Guid JobId);
public sealed record UniversityReferralUpdateRequest(bool Accept, string? Reason);
public sealed record StudentReferralResponseRequest(bool Accept, Guid? ResumeId);
public sealed record UniversityReferralDto(Guid Id, Guid JobId, string JobTitle, string CompanyName, Guid StudentProfileId,
    string StudentName, UniversityReferralStatus Status, DateTimeOffset CreatedAt, DateTimeOffset? RecruiterReviewedAt,
    string? RecruiterReason, DateTimeOffset? StudentRespondedAt, Guid? ApplicationId);
public sealed record RecruiterUniversityReferralDto(Guid Id, Guid JobId, string JobTitle, Guid StudentProfileId,
    string StudentName, string StudentEmail, string? Headline, string? Location, IReadOnlyList<string> Skills,
    string UniversityName, DateTimeOffset SentAt, UniversityReferralStatus Status);
public sealed record StudentUniversityReferralDto(Guid Id, Guid JobId, string JobTitle, string CompanyName,
    string UniversityName, DateTimeOffset SentAt, UniversityReferralStatus Status, string? RecruiterReason,
    Guid? ApplicationId, bool JobAvailable);
public sealed record CategoryCreateRequest(string Name);
public sealed record CategoryRequest(string Name, string Slug, bool IsActive = true);
public sealed record SkillAdminRequest(string Name, Guid CategoryId, bool IsActive = true);
public sealed record SuspensionRequest(bool Suspended);
public sealed record AdminOverviewDto(int PendingCompanies, int PendingJobs, int PublishedJobs, int ActiveUniversities);
