using CareerBridge.Domain.Accounts;
using CareerBridge.Domain.Common;
using CareerBridge.Domain.Opportunities;

namespace CareerBridge.Domain.Universities;

public sealed class UniversityStudentReferral
{
    private UniversityStudentReferral() { }

    public UniversityStudentReferral(Guid universityId, Guid jobId, Guid profileId, Guid createdByUserId, DateTimeOffset createdAt)
    {
        Id = Guid.NewGuid();
        UniversityId = universityId;
        JobId = jobId;
        ProfileId = profileId;
        CreatedByUserId = createdByUserId;
        CreatedAt = createdAt;
        Status = UniversityReferralStatus.PendingRecruiter;
    }

    public Guid Id { get; private set; }
    public Guid UniversityId { get; private set; }
    public Guid JobId { get; private set; }
    public Guid ProfileId { get; private set; }
    public Guid CreatedByUserId { get; private set; }
    public UniversityReferralStatus Status { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset? RecruiterReviewedAt { get; private set; }
    public string? RecruiterReason { get; private set; }
    public DateTimeOffset? StudentRespondedAt { get; private set; }
    public Guid? ApplicationId { get; private set; }
    public University? University { get; private set; }
    public Job? Job { get; private set; }
    public JobSeekerProfile? Profile { get; private set; }

    public void RecruiterRespond(bool accepted, string? reason, DateTimeOffset respondedAt)
    {
        if (Status != UniversityReferralStatus.PendingRecruiter)
            throw new DomainException("Only a referral awaiting company review can be answered.");

        Status = accepted ? UniversityReferralStatus.PendingStudent : UniversityReferralStatus.RecruiterDeclined;
        RecruiterReviewedAt = respondedAt;
        RecruiterReason = accepted || string.IsNullOrWhiteSpace(reason) ? null : reason.Trim()[..Math.Min(reason.Trim().Length, 500)];
    }

    public void StudentRespond(bool accepted, Guid? applicationId, DateTimeOffset respondedAt)
    {
        if (Status != UniversityReferralStatus.PendingStudent)
            throw new DomainException("Only an invitation awaiting the student's response can be answered.");
        if (accepted && applicationId is null)
            throw new DomainException("An accepted participation invitation must create an application.");

        Status = accepted ? UniversityReferralStatus.StudentAccepted : UniversityReferralStatus.StudentDeclined;
        ApplicationId = accepted ? applicationId : null;
        StudentRespondedAt = respondedAt;
    }
}
