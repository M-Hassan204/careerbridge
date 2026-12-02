namespace CareerBridge.Application.Services;

public sealed record SkillMatchResult(int? Score, IReadOnlyList<string> Matched, IReadOnlyList<string> Missing);

public static class SkillMatcher
{
    public static SkillMatchResult Match(IEnumerable<string> requiredSkills, IEnumerable<string> candidateSkills)
    {
        var required = requiredSkills.Where(static x => !string.IsNullOrWhiteSpace(x)).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        var candidate = candidateSkills.Where(static x => !string.IsNullOrWhiteSpace(x)).ToHashSet(StringComparer.OrdinalIgnoreCase);
        if (required.Length == 0) return new SkillMatchResult(null, [], []);
        var matched = required.Where(candidate.Contains).ToArray();
        var missing = required.Where(x => !candidate.Contains(x)).ToArray();
        return new SkillMatchResult((int)Math.Round(matched.Length * 100m / required.Length, MidpointRounding.AwayFromZero), matched, missing);
    }
}
