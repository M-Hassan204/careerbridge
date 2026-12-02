namespace CareerBridge.Domain.Universities;

public sealed class UniversityRepresentative
{
    private UniversityRepresentative() { }
    public UniversityRepresentative(Guid userId, Guid universityId) { UserId = userId; UniversityId = universityId; CreatedAt = DateTimeOffset.UtcNow; }
    public Guid UserId { get; private set; }
    public Guid UniversityId { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
}
