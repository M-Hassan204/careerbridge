using CareerBridge.Application.Contracts;

namespace CareerBridge.Application.Abstractions;

public interface IResumePdfGenerator
{
    byte[] Generate(ResumePdfModel model, string language);
}

public sealed record ResumePdfModel(string Name, string Email, string? Phone, string? Summary,
    IReadOnlyList<ResumeEducation> Education, IReadOnlyList<ResumeExperience> Experience, IReadOnlyList<string> Skills,
    string? Headline = null, string? Location = null, string? LinkedInUrl = null, string? PortfolioUrl = null,
    string? FieldOfInterest = null, string? ExperienceLevel = null, string? KeyStrengths = null,
    IReadOnlyList<string>? TechnicalSkills = null, IReadOnlyList<string>? SoftSkills = null,
    IReadOnlyList<string>? ToolsAndTechnologies = null, IReadOnlyList<ResumeProject>? Projects = null,
    IReadOnlyList<ResumeCertification>? Certifications = null, IReadOnlyList<ResumeLanguage>? Languages = null);
