using System.Text;
using CareerBridge.Application.Abstractions;
using CareerBridge.Application.Contracts;
using CareerBridge.Infrastructure.Files;

namespace CareerBridge.Application.Tests;

public sealed class ResumePdfGeneratorTests
{
    [Fact]
    public void Arabic_resume_is_generated_as_a_pdf()
    {
        var generator = new QuestPdfResumeGenerator();
        var content = new ResumePdfModel("طالب تجريبي", "student@example.test", null, "نبذة مهنية",
            [new ResumeEducation("جامعة تجريبية", "بكالوريوس", "علوم الحاسب", "2023–2027")],
            [new ResumeExperience("معمل", "متدرب", "أنشأت لوحة معلومات صغيرة.", "صيف 2025")],
            ["C#", "TypeScript"]);

        var pdf = generator.Generate(content, "ar");

        Assert.StartsWith("%PDF-", Encoding.ASCII.GetString(pdf));
        Assert.InRange(pdf.Length, 5, 10_000_000);
    }
}
