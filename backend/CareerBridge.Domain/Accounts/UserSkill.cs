using CareerBridge.Domain.Common;
using CareerBridge.Domain.Opportunities;

namespace CareerBridge.Domain.Accounts;

public sealed class UserSkill
{
    private UserSkill() { }

    public UserSkill(Guid profileId, Guid skillId, ProficiencyLevel proficiency, decimal yearsOfExperience)
    {
        if (yearsOfExperience is < 0 or > 80) throw new DomainException("Years of experience must be between 0 and 80.");
        ProfileId = profileId; SkillId = skillId; Proficiency = proficiency; YearsOfExperience = yearsOfExperience;
    }

    public Guid ProfileId { get; private set; }
    public Guid SkillId { get; private set; }
    public ProficiencyLevel Proficiency { get; private set; }
    public decimal YearsOfExperience { get; private set; }
    public Skill? Skill { get; private set; }
}
