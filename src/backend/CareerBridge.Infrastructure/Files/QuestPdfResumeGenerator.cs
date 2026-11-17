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
        var titleEducation = english ? "Education" : "التعليم";
        var titleExperience = english ? "Experience" : "الخبرة";
        var titleSkills = english ? "Skills" : "المهارات";
        var titleSummary = english ? "Profile" : "نبذة مهنية";

        return Document.Create(document => document.Page(page =>
        {
            page.Size(PageSizes.A4);
            page.Margin(42);
            page.PageColor(Colors.White);
            page.ContentFromRightToLeft();
            page.DefaultTextStyle(style => style.FontFamily("Noto Sans Arabic", "Lato").FontSize(10).FontColor("#1D2B32"));
            page.Header().Column(header =>
            {
                header.Item().Text(model.Name).FontSize(24).SemiBold().FontColor("#17364D");
                header.Item().PaddingTop(5).ContentFromLeftToRight().AlignRight().Text(string.Join("  ·  ", new[] { model.Email, model.Phone }.Where(x => !string.IsNullOrWhiteSpace(x)))).FontSize(9).FontColor("#52646B");
                header.Item().PaddingTop(12).Height(2).Background("#087E83");
            });
            page.Content().PaddingTop(18).Column(column =>
            {
                if (!string.IsNullOrWhiteSpace(model.Summary)) AddSection(column, titleSummary, model.Summary);
                if (model.Experience.Count > 0)
                {
                    column.Item().PaddingTop(12).Text(titleExperience).FontSize(14).SemiBold().FontColor("#087E83");
                    foreach (var item in model.Experience)
                    {
                        column.Item().PaddingTop(5).Text(text =>
                        {
                            text.Span(item.JobTitle).SemiBold(); text.Span($" — {item.Employer} · {item.Period}").FontColor("#52646B");
                        });
                        if (!string.IsNullOrWhiteSpace(item.Description)) column.Item().Text(item.Description).FontSize(9);
                    }
                }
                if (model.Education.Count > 0)
                {
                    column.Item().PaddingTop(12).Text(titleEducation).FontSize(14).SemiBold().FontColor("#087E83");
                    foreach (var item in model.Education)
                        column.Item().PaddingTop(5).Text($"{item.Degree} · {item.FieldOfStudy} — {item.Institution} · {item.Period}");
                }
                if (model.Skills.Count > 0) AddSection(column, titleSkills, string.Join("  ·  ", model.Skills));
            });
            page.Footer().AlignCenter().DefaultTextStyle(style => style.FontSize(8).FontColor("#75858A")).Text(text =>
            {
                text.Span("Career Bridge").FontColor("#087E83");
                text.Span("  ·  ");
                text.CurrentPageNumber();
            });
        })).GeneratePdf();
    }

    private static void AddSection(ColumnDescriptor column, string title, string content)
    {
        column.Item().PaddingTop(12).Text(title).FontSize(14).SemiBold().FontColor("#087E83");
        column.Item().PaddingTop(5).Text(content);
    }
}
