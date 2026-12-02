using CareerBridge.Domain.Common;
using CareerBridge.Domain.Accounts;
using CareerBridge.Domain.Opportunities;
using ApplicationState = CareerBridge.Domain.ApplicationStatus;

namespace CareerBridge.Domain.Applications;

public sealed class JobApplication
{
    private JobApplication() { }
    public JobApplication(Guid jobId, Guid profileId, Guid? resumeId, string? coverLetter, DateTimeOffset now)
    {
        Id = Guid.NewGuid(); JobId = jobId; ProfileId = profileId; ResumeId = resumeId;
        CoverLetter = string.IsNullOrWhiteSpace(coverLetter) ? null : coverLetter.Trim();
        if (CoverLetter?.Length > 3000) throw new DomainException("Cover letter must be 3000 characters or fewer.");
        Status = ApplicationState.Submitted; AppliedAt = now; UpdatedAt = now;
    }
    public Guid Id { get; private set; }
    public Guid JobId { get; private set; }
    public Guid ProfileId { get; private set; }
    public Guid? ResumeId { get; private set; }
    public ApplicationState Status { get; private set; }
    public string? CoverLetter { get; private set; }
    public DateTimeOffset AppliedAt { get; private set; }
    public DateTimeOffset UpdatedAt { get; private set; }
    public byte[] RowVersion { get; private set; } = [];
    public Job? Job { get; private set; }
    public Resume? Resume { get; private set; }
    public JobSeekerProfile? JobSeekerProfile { get; private set; }
    public void TransitionTo(ApplicationState next, DateTimeOffset now)
    {
        var valid = (Status, next) switch
        {
            (ApplicationState.Submitted, ApplicationState.UnderReview or ApplicationState.Withdrawn) => true,
            (ApplicationState.UnderReview, ApplicationState.Accepted or ApplicationState.Rejected or ApplicationState.Withdrawn) => true,
            _ => false
        };
        if (!valid) throw new DomainException($"Application cannot transition from {Status} to {next}.");
        Status = next; UpdatedAt = now;
    }
}
