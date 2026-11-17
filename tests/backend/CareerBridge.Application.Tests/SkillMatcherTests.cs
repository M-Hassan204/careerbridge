using CareerBridge.Application.Services;

namespace CareerBridge.Application.Tests;

public sealed class SkillMatcherTests
{
    [Fact]
    public void No_required_skills_has_no_score()
    {
        var result = SkillMatcher.Match([], ["C#"]);

        Assert.Null(result.Score);
        Assert.Empty(result.Matched);
        Assert.Empty(result.Missing);
    }

    [Fact]
    public void Matching_is_case_insensitive_and_duplicate_requirements_count_once()
    {
        var result = SkillMatcher.Match(["C#", "React", "c#"], ["react"]);

        Assert.Equal(50, result.Score);
        Assert.Equal(["React"], result.Matched);
        Assert.Equal(["C#"], result.Missing);
    }

    [Fact]
    public void Empty_skill_names_are_ignored()
    {
        var result = SkillMatcher.Match(["", "   ", "SQL"], ["SQL"]);

        Assert.Equal(100, result.Score);
        Assert.Equal(["SQL"], result.Matched);
        Assert.Empty(result.Missing);
    }
}
