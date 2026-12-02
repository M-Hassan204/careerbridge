namespace CareerBridge.Domain.Opportunities;

public sealed class JobSkill
{
    private JobSkill() { }
    public JobSkill(Guid jobId, Guid skillId) { JobId = jobId; SkillId = skillId; }
    public Guid JobId { get; private set; }
    public Guid SkillId { get; private set; }
    public Skill? Skill { get; private set; }
}
