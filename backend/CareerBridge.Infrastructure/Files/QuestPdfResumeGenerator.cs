using CareerBridge.Application.Abstractions;
using CareerBridge.Application.Contracts;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace CareerBridge.Infrastructure.Files;

public sealed class QuestPdfResumeGenerator : IResumePdfGenerator
{
    public QuestPdfResumeGenerator()
    {
        QuestPDF.Settings.License = LicenseType.Community;
        QuestPDF.Settings.UseSystemFonts = false;
        QuestPDF.Settings.FontDiscoveryPath = Path.Combine(AppContext.BaseDirectory, "Fonts");
    }

    public byte[] Generate(ResumePdfModel model, string language)
    {
        var english = language == "en";

        var titleSummary = english ? "PROFESSIONAL SUMMARY" : "نبذة مهنية";
        var titleEducation = english ? "EDUCATION" : "التعليم";
        var titleExperience = english ? "EXPERIENCE" : "الخبرة العملية";
        var titleProjects = english ? "PROJECTS" : "المشاريع";
        var titleSkills = english ? "SKILLS" : "المهارات";
        var titleCertifications = english ? "CERTIFICATIONS & COURSES" : "الشهادات والدورات";
        var titleLanguages = english ? "LANGUAGES" : "اللغات";

        return Document.Create(document => document.Page(page =>
        {
            page.Size(PageSizes.A4);
            page.MarginHorizontal(38);
            page.MarginVertical(34);
            page.PageColor(Colors.White);
            if (english)
                page.ContentFromLeftToRight();
            else
                page.ContentFromRightToLeft();

            page.DefaultTextStyle(style => style.FontFamily("Noto Sans Arabic", "Lato").FontSize(9.5f).FontColor("#111827"));

            page.Header().ShowOnce().PaddingBottom(12).Column(header =>
            {
                header.Item().Background("#17324D").Padding(17).Column(intro =>
                {
                    intro.Item().Text(model.Name).FontSize(24).Bold().FontColor(Colors.White);

                    if (!string.IsNullOrWhiteSpace(model.Headline))
                        intro.Item().PaddingTop(3).Text(model.Headline).FontSize(11).SemiBold().FontColor("#D9E8F2");

                    var contactParts = new[] { model.Email, model.Phone, model.Location }
                        .Where(x => !string.IsNullOrWhiteSpace(x))
                        .ToArray();
                    if (contactParts.Length > 0)
                        intro.Item().PaddingTop(7).Text(string.Join("  •  ", contactParts)).FontSize(9).FontColor("#F3F7FA");

                    if (!string.IsNullOrWhiteSpace(model.LinkedInUrl) || !string.IsNullOrWhiteSpace(model.PortfolioUrl))
                    {
                        intro.Item().PaddingTop(4).Text(text =>
                        {
                            text.DefaultTextStyle(s => s.FontSize(8.8f).FontColor("#D9E8F2"));
                            var hasLinkedIn = !string.IsNullOrWhiteSpace(model.LinkedInUrl);
                            if (hasLinkedIn)
                            {
                                var url = model.LinkedInUrl!.Trim();
                                text.Span("LinkedIn: ");
                                text.Hyperlink(url, NormalizeUrl(url)).Underline();
                            }
                            if (!string.IsNullOrWhiteSpace(model.PortfolioUrl))
                            {
                                if (hasLinkedIn) text.Span("  |  ");
                                var url = model.PortfolioUrl.Trim();
                                text.Span($"{(english ? "Portfolio / GitHub" : "المعرض / GitHub")}: ");
                                text.Hyperlink(url, NormalizeUrl(url)).Underline();
                            }
                        });
                    }

                });
                header.Item().Height(3).Background("#13A89E");
            });

            page.Content().Column(column =>
            {
                var hasSummaryBlock = !string.IsNullOrWhiteSpace(model.Summary) ||
                                      !string.IsNullOrWhiteSpace(model.FieldOfInterest) ||
                                      !string.IsNullOrWhiteSpace(model.ExperienceLevel) ||
                                      !string.IsNullOrWhiteSpace(model.KeyStrengths);
                if (hasSummaryBlock)
                {
                    AddSectionHeader(column, titleSummary);
                    if (!string.IsNullOrWhiteSpace(model.Summary))
                        column.Item().PaddingTop(4).Background("#F3F7FA").Padding(9).Text(model.Summary).LineHeight(1.35f).FontColor("#263746");

                    var metaLines = new List<(string Label, string Value)>();
                    if (!string.IsNullOrWhiteSpace(model.FieldOfInterest))
                        metaLines.Add((english ? "Field of Interest" : "مجال الاهتمام", model.FieldOfInterest));
                    if (!string.IsNullOrWhiteSpace(model.ExperienceLevel))
                        metaLines.Add((english ? "Experience Level" : "مستوى الخبرة", model.ExperienceLevel));
                    if (!string.IsNullOrWhiteSpace(model.KeyStrengths))
                        metaLines.Add((english ? "Key Strengths" : "أبرز نقاط القوة", model.KeyStrengths));

                    foreach (var (label, value) in metaLines)
                    {
                        column.Item().PaddingTop(2).Text(text =>
                        {
                            text.Span($"{label}: ").SemiBold().FontSize(9.5f);
                            text.Span(value).FontSize(9.5f).FontColor("#374151");
                        });
                    }
                }

                if (model.Experience.Count > 0)
                {
                    AddSectionHeader(column, titleExperience);
                    foreach (var item in model.Experience)
                    {
                        column.Item().ShowEntire().PaddingTop(5).BorderLeft(2).BorderColor("#D9E5EB").Background("#F8FAFC").Padding(8).Column(entry =>
                        {
                            entry.Item().Text(text =>
                            {
                                text.Span(item.JobTitle).SemiBold().FontColor("#17324D");
                                if (!string.IsNullOrWhiteSpace(item.Employer))
                                    text.Span($" — {item.Employer}").FontColor("#374151");
                                if (!string.IsNullOrWhiteSpace(item.EmploymentType))
                                    text.Span($" ({item.EmploymentType})").FontSize(9).FontColor("#4B5563");
                                if (!string.IsNullOrWhiteSpace(item.Period))
                                    text.Span($"  |  {item.Period}").FontSize(9).FontColor("#4B5563");
                            });
                            entry.Item().Element(container => AddBulletsOrParagraph(container, item.Description));
                            if (!string.IsNullOrWhiteSpace(item.Achievements))
                            {
                                entry.Item().PaddingTop(3).Text(english ? "Key Achievements:" : "أبرز الإنجازات:").SemiBold().FontSize(9).FontColor("#0F766E");
                                entry.Item().Element(container => AddBulletsOrParagraph(container, item.Achievements));
                            }
                        });
                    }
                }

                if (model.Education.Count > 0)
                {
                    AddSectionHeader(column, titleEducation);
                    foreach (var item in model.Education)
                    {
                        column.Item().ShowEntire().PaddingTop(5).BorderLeft(2).BorderColor("#D9E5EB").Background("#F8FAFC").Padding(8).Column(entry =>
                        {
                            entry.Item().Text(text =>
                            {
                                if (!string.IsNullOrWhiteSpace(item.Degree)) text.Span(item.Degree).SemiBold().FontColor("#17324D");
                                if (!string.IsNullOrWhiteSpace(item.FieldOfStudy)) text.Span($" — {item.FieldOfStudy}");
                            });
                            var details = new[] { item.Institution, item.Period }.Where(x => !string.IsNullOrWhiteSpace(x)).ToArray();
                            if (details.Length > 0) entry.Item().PaddingTop(2).Text(string.Join("  |  ", details)).FontSize(9).FontColor("#526273");
                            if (!string.IsNullOrWhiteSpace(item.Gpa))
                            {
                                var gpaText = $"{(english ? "GPA" : "المعدل التراكمي")}: \u2066{item.Gpa}\u2069";
                                var badge = entry.Item().PaddingTop(5).Background("#E7F5F2").PaddingHorizontal(7).PaddingVertical(4);
                                if (english)
                                    badge.ContentFromLeftToRight().Text(gpaText).FontSize(9).SemiBold().FontColor("#0F766E");
                                else
                                    badge.ContentFromRightToLeft().Text(gpaText).FontSize(9).SemiBold().FontColor("#0F766E");
                            }
                        });
                    }
                }

                if (model.Projects is { Count: > 0 })
                {
                    AddSectionHeader(column, titleProjects);
                    foreach (var project in model.Projects)
                    {
                        column.Item().ShowEntire().PaddingTop(5).BorderLeft(2).BorderColor("#D9E5EB").Background("#F8FAFC").Padding(8).Column(entry =>
                        {
                            entry.Item().Text(text =>
                            {
                                text.Span(project.Name).SemiBold().FontColor("#17324D");
                                if (!string.IsNullOrWhiteSpace(project.Role))
                                    text.Span($" — {project.Role}").FontColor("#374151");
                                if (!string.IsNullOrWhiteSpace(project.Link))
                                {
                                    var url = project.Link.Trim();
                                    text.Span("  |  ").FontSize(9).FontColor("#374151");
                                    text.Hyperlink(url, NormalizeUrl(url)).FontSize(9).FontColor("#0F766E").Underline();
                                }
                            });
                            entry.Item().Element(container => AddBulletsOrParagraph(container, project.Description));
                            if (!string.IsNullOrWhiteSpace(project.Technologies))
                                entry.Item().PaddingTop(2).Text(text =>
                                {
                                    text.Span($"{(english ? "Technologies" : "التقنيات المستخدمة")}: ").SemiBold().FontSize(9).FontColor("#0F766E");
                                    text.Span(project.Technologies).FontSize(9).FontColor("#374151");
                                });
                        });
                    }
                }

                var hasCategorizedSkills = (model.TechnicalSkills?.Count ?? 0) > 0 ||
                                           (model.ToolsAndTechnologies?.Count ?? 0) > 0 ||
                                           (model.SoftSkills?.Count ?? 0) > 0;
                if (hasCategorizedSkills || model.Skills.Count > 0)
                {
                    AddSectionHeader(column, titleSkills);
                    if (hasCategorizedSkills)
                    {
                        AddSkillCategory(column, english ? "Technical Skills" : "المهارات التقنية", model.TechnicalSkills);
                        AddSkillCategory(column, english ? "Tools & Technologies" : "الأدوات والتقنيات", model.ToolsAndTechnologies);
                        AddSkillCategory(column, english ? "Soft Skills" : "المهارات الشخصية", model.SoftSkills);
                    }
                    else
                    {
                        column.Item().PaddingTop(4).Background("#F3F7FA").Padding(8).Text(string.Join("  •  ", model.Skills)).FontSize(9.5f);
                    }
                }

                if (model.Certifications is { Count: > 0 })
                {
                    AddSectionHeader(column, titleCertifications);
                    foreach (var cert in model.Certifications)
                    {
                        column.Item().PaddingTop(4).Text(text =>
                        {
                            text.Span(cert.Name).SemiBold();
                            if (!string.IsNullOrWhiteSpace(cert.Issuer))
                                text.Span($" — {cert.Issuer}").FontColor("#374151");
                            if (!string.IsNullOrWhiteSpace(cert.IssueDate))
                                text.Span($"  |  {cert.IssueDate}").FontSize(9).FontColor("#4B5563");
                        });
                        if (!string.IsNullOrWhiteSpace(cert.CredentialUrl))
                        {
                            var url = cert.CredentialUrl.Trim();
                            column.Item().PaddingTop(1).Text(text =>
                            {
                                text.Hyperlink(url, NormalizeUrl(url)).FontSize(8.5f).FontColor("#374151").Underline();
                            });
                        }
                    }
                }

                if (model.Languages is { Count: > 0 })
                {
                    AddSectionHeader(column, titleLanguages);
                    var items = model.Languages
                        .Where(x => !string.IsNullOrWhiteSpace(x.Name))
                        .Select(x => string.IsNullOrWhiteSpace(x.Proficiency) ? x.Name : $"{x.Name} ({x.Proficiency})")
                        .ToArray();
                    if (items.Length > 0)
                        column.Item().PaddingTop(4).Background("#F3F7FA").Padding(8).Text(string.Join("  •  ", items)).FontSize(9.5f);
                }
            });

            page.Footer().AlignCenter().ContentFromLeftToRight().DefaultTextStyle(style => style.FontSize(8).FontColor("#6B7280")).Text(text =>
            {
                text.CurrentPageNumber();
                text.Span(" / ");
                text.TotalPages();
            });
        })).GeneratePdf();
    }

    private static void AddSectionHeader(ColumnDescriptor column, string title)
    {
        column.Item().PaddingTop(12).Row(row =>
        {
            row.ConstantItem(4).Height(15).Background("#13A89E");
            row.RelativeItem().PaddingLeft(8).Row(heading =>
            {
                heading.AutoItem().Text(title).FontSize(10.5f).Bold().FontColor("#17324D");
                heading.RelativeItem().PaddingLeft(9).PaddingTop(7).Height(0.75f).Background("#D9E5EB");
            });
        });
    }

    private static void AddBulletsOrParagraph(IContainer container, string? content)
    {
        if (string.IsNullOrWhiteSpace(content)) return;
        var lines = content.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        container.Column(column =>
        {
            foreach (var raw in lines)
            {
                var line = raw.TrimStart('•', '-', '*').Trim();
                if (!string.IsNullOrWhiteSpace(line))
                    column.Item().PaddingTop(2).Text($"•  {line}").FontSize(9.5f).FontColor("#1F2937").LineHeight(1.25f);
            }
        });
    }

    private static void AddSkillCategory(ColumnDescriptor column, string label, IReadOnlyList<string>? skills)
    {
        if (skills is not { Count: > 0 }) return;
        column.Item().PaddingTop(3).Text(text =>
        {
            text.Span($"{label}: ").SemiBold().FontSize(9.5f);
            text.Span(string.Join(", ", skills)).FontSize(9.5f).FontColor("#1F2937");
        });
    }

    private static string NormalizeUrl(string url) =>
        url.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
        url.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
            ? url
            : $"https://{url}";
}
