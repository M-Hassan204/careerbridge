using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CareerBridge.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class MapLegacySkillsToCategories : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                UPDATE skill
                SET skill.CategoryId = category.Id
                FROM [Skills] AS skill
                INNER JOIN [Categories] AS category
                    ON category.Slug = CASE skill.Name
                        WHEN N'C#' THEN N'information-technology'
                        WHEN N'TypeScript' THEN N'information-technology'
                        WHEN N'React' THEN N'information-technology'
                        WHEN N'ASP.NET Core' THEN N'information-technology'
                        WHEN N'Git & GitHub' THEN N'information-technology'
                        WHEN N'SQL' THEN N'data-research'
                        WHEN N'تحليل البيانات / Data Analysis' THEN N'data-research'
                        WHEN N'Python' THEN N'data-research'
                        WHEN N'إحصاء ورسوم بيانية / Data Visualization' THEN N'data-research'
                        WHEN N'إدارة المشاريع / Project Management' THEN N'business-management'
                        WHEN N'التواصل / Communication' THEN N'business-management'
                        WHEN N'تحليل الأعمال / Business Analysis' THEN N'business-management'
                        WHEN N'تصميم UX / UX Design' THEN N'design-creative'
                        WHEN N'تصميم UI / UX Design' THEN N'design-creative'
                        WHEN N'Figma' THEN N'design-creative'
                        WHEN N'التسويق الرقمي / Digital Marketing' THEN N'marketing'
                        WHEN N'تحسين محركات البحث / SEO' THEN N'marketing'
                        WHEN N'إدارة المحتوى / Content Marketing' THEN N'marketing'
                        WHEN N'AutoCAD' THEN N'engineering'
                        WHEN N'SOLIDWORKS' THEN N'engineering'
                        WHEN N'إدارة المواقع والجودة / Engineering & QA' THEN N'engineering'
                        WHEN N'التوظيف واستقطاب المواهب / Talent Acquisition' THEN N'human-resources'
                        WHEN N'إدارة الأداء / Performance Management' THEN N'human-resources'
                        WHEN N'شؤون العاملين / HR Operations' THEN N'human-resources'
                    END;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // The previous category assignment was ambiguous, so it cannot be restored safely.
        }
    }
}
