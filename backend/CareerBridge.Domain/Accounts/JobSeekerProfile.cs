using CareerBridge.Domain.Applications;
using CareerBridge.Domain.Common;
using CareerBridge.Domain.Universities;

namespace CareerBridge.Domain.Accounts;

public sealed class JobSeekerProfile
{
    private JobSeekerProfile() { }
    public JobSeekerProfile(Guid userId, DateTimeOffset createdAt, Gender? gender = null)
    {
        Id = Guid.NewGuid();
        UserId = userId;
        CreatedAt = createdAt;
        Gender = gender;
    }



    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public string? Headline { get; private set; }
    public string? Summary { get; private set; }
    public string? Location { get; private set; }
    public Gender? Gender { get; private set; }

    public Guid? UniversityId { get; private set; }
    public string? UniversityStudentId { get; private set; }
    public bool UniversityRecommendationsConsent { get; private set; }
    public bool UniversityReferralConsent { get; private set; }
    public UniversityAffiliationStatus UniversityAffiliationStatus { get; private set; }
    public DateTimeOffset? UniversityRequestedAt { get; private set; }
    public DateTimeOffset? UniversityReviewedAt { get; private set; }
    public string? UniversityReviewNote { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public University? University { get; private set; }
    public ICollection<Education> Educations { get; private set; } = new List<Education>();
    public ICollection<Experience> Experiences { get; private set; } = new List<Experience>();
    public ICollection<Project> Projects { get; private set; } = new List<Project>();
    public ICollection<UserSkill> Skills { get; private set; } = new List<UserSkill>();
    public ICollection<Resume> Resumes { get; private set; } = new List<Resume>();

    public void Update(string? headline, string? summary, string? location)
    {
        Headline = Optional(headline, 120, nameof(headline));
        Summary = Optional(summary, 2000, nameof(summary));
        Location = Optional(location, 120, nameof(location));
    }

    public void RequestUniversity(Guid? universityId, string? universityStudentId, bool recommendationsConsent, bool referralConsent, DateTimeOffset requestedAt)
    {
        if (referralConsent && (universityId is null || !recommendationsConsent))
            throw new DomainException("University referral consent requires an active university link request.");

        var normalizedStudentId = Optional(universityStudentId, 80, nameof(universityStudentId));
        if (universityId is not null && recommendationsConsent && normalizedStudentId is null)
            throw new DomainException("A university student ID is required for an affiliation request.");

        if (universityId is null || !recommendationsConsent)
        {
            UniversityId = null;
            UniversityStudentId = null;
            UniversityRecommendationsConsent = false;
            UniversityReferralConsent = false;
            UniversityAffiliationStatus = UniversityAffiliationStatus.NotRequested;
            UniversityRequestedAt = null;
            UniversityReviewedAt = null;
            UniversityReviewNote = null;
            return;
        }

        if (UniversityId != universityId || UniversityStudentId != normalizedStudentId ||
            UniversityAffiliationStatus is UniversityAffiliationStatus.NotRequested or UniversityAffiliationStatus.Rejected)
        {
            UniversityId = universityId;
            UniversityStudentId = normalizedStudentId;
            UniversityAffiliationStatus = UniversityAffiliationStatus.Pending;
            UniversityRequestedAt = requestedAt;
            UniversityReviewedAt = null;
            UniversityReviewNote = null;
        }

        UniversityStudentId = normalizedStudentId;
        UniversityRecommendationsConsent = true;
        UniversityReferralConsent = referralConsent;
    }

    public void RemoveUniversityAffiliation()
    {
        if (UniversityId is null || UniversityAffiliationStatus != UniversityAffiliationStatus.Approved)
            throw new DomainException("Only an approved university affiliation can be removed by its representative.");

        UniversityId = null;
        UniversityStudentId = null;
        UniversityRecommendationsConsent = false;
        UniversityReferralConsent = false;
        UniversityAffiliationStatus = UniversityAffiliationStatus.NotRequested;
        UniversityRequestedAt = null;
        UniversityReviewedAt = null;
        UniversityReviewNote = null;
    }

    public void ReviewUniversityAffiliation(bool approved, string? note, DateTimeOffset reviewedAt)
    {
        if (UniversityId is null || UniversityAffiliationStatus != UniversityAffiliationStatus.Pending)
            throw new DomainException("Only a pending university affiliation can be reviewed.");

        UniversityAffiliationStatus = approved ? UniversityAffiliationStatus.Approved : UniversityAffiliationStatus.Rejected;
        UniversityReviewedAt = reviewedAt;
        UniversityReviewNote = approved || string.IsNullOrWhiteSpace(note)
            ? null
            : note.Trim()[..Math.Min(note.Trim().Length, 500)];
    }

    private static string? Optional(string? value, int maxLength, string field) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim().Length <= maxLength
            ? value.Trim()
            : throw new DomainException($"{field} exceeds {maxLength} characters.");
}
