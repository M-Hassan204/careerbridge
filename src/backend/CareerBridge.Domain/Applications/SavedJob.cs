using CareerBridge.Domain.Accounts;
using CareerBridge.Domain.Opportunities;

namespace CareerBridge.Domain.Applications;

public sealed class SavedJob
{
    private SavedJob() { }

    public SavedJob(Guid profileId, Guid jobId, DateTimeOffset savedAt)
    {
        ProfileId = profileId;
        JobId = jobId;
        SavedAt = savedAt;
    }

    public Guid ProfileId { get; private set; }
    public Guid JobId { get; private set; }
    public DateTimeOffset SavedAt { get; private set; }
    public JobSeekerProfile? Profile { get; private set; }
    public Job? Job { get; private set; }
}
