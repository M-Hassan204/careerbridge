using CareerBridge.Domain.Opportunities;

namespace CareerBridge.Domain.Universities;

public sealed class UniversityRecommendation
{
    private UniversityRecommendation() { }
    public UniversityRecommendation(Guid universityId, Guid jobId, Guid createdByUserId, DateTimeOffset createdAt)
    {
        Id = Guid.NewGuid(); UniversityId = universityId; JobId = jobId; CreatedByUserId = createdByUserId; CreatedAt = createdAt;
    }
    public Guid Id { get; private set; }
    public Guid UniversityId { get; private set; }
    public Guid JobId { get; private set; }
    public Guid CreatedByUserId { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public University? University { get; private set; }
    public Job? Job { get; private set; }
}
