using CareerBridge.Application.Contracts;

namespace CareerBridge.Application.Abstractions;

public interface IResumePdfGenerator
{
    byte[] Generate(ResumePdfModel model, string language);
}

public sealed record ResumePdfModel(string Name, string Email, string? Phone, string? Summary,
    IReadOnlyList<ResumeEducation> Education, IReadOnlyList<ResumeExperience> Experience, IReadOnlyList<string> Skills);
