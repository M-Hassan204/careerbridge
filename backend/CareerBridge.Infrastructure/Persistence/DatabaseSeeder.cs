using CareerBridge.Application.Common;
using CareerBridge.Domain.Opportunities;
using CareerBridge.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace CareerBridge.Infrastructure.Persistence;

public sealed class DatabaseSeeder(
    CareerBridgeDbContext db,
    RoleManager<IdentityRole<Guid>> roles,
    UserManager<ApplicationUser> users,
    IConfiguration configuration,
    DemoDataSeeder demoData,
    ILogger<DatabaseSeeder> logger)
{
    public async Task SeedAsync(CancellationToken ct)
    {
        foreach (var name in CareerRoles.All)
            if (!await roles.RoleExistsAsync(name))
            {
                var result = await roles.CreateAsync(new IdentityRole<Guid> { Id = Guid.NewGuid(), Name = name, NormalizedName = name.ToUpperInvariant() });
                if (!result.Succeeded) throw new InvalidOperationException($"Could not create the {name} role.");
            }

        var adminEmail = configuration["Admin:Email"];
        var adminPassword = configuration["Admin:Password"];
        if (string.IsNullOrWhiteSpace(adminEmail) != string.IsNullOrWhiteSpace(adminPassword))
            throw new InvalidOperationException("Configure both Admin:Email and Admin:Password to bootstrap an administrator.");
        if (!string.IsNullOrWhiteSpace(adminEmail) && !string.IsNullOrWhiteSpace(adminPassword))
        {
            var admin = await users.FindByEmailAsync(adminEmail);
            if (admin is null)
            {
                admin = new ApplicationUser
                {
                    Id = Guid.NewGuid(), Email = adminEmail, UserName = adminEmail, FirstName = "Platform", LastName = "Admin",
                    EmailConfirmed = true, CreatedAt = DateTimeOffset.UtcNow, LockoutEnabled = true
                };
                var created = await users.CreateAsync(admin, adminPassword);
                if (!created.Succeeded) throw new InvalidOperationException("The configured administrator did not meet the password policy.");
            }
            if (!await users.IsInRoleAsync(admin, CareerRoles.Admin))
            {
                var added = await users.AddToRoleAsync(admin, CareerRoles.Admin);
                if (!added.Succeeded) throw new InvalidOperationException("Could not grant the administrator role.");
            }
        }
        (string Name, string Slug)[] categories =
        [
            ("تقنية المعلومات / Information Technology", "information-technology"),
            ("الأعمال والإدارة / Business & Management", "business-management"),
            ("التصميم والإبداع / Design & Creative", "design-creative"),
            ("التسويق / Marketing", "marketing"),
            ("الهندسة / Engineering", "engineering"),
            ("البيانات والبحث / Data & Research", "data-research"),
            ("الموارد البشرية / Human Resources", "human-resources"),
            ("المهارات العامة / General Skills", "general-skills")
        ];
        var categoryMap = new Dictionary<string, Category>(StringComparer.OrdinalIgnoreCase);
        foreach (var (name, slug) in categories)
        {
            var existing = await db.Categories.SingleOrDefaultAsync(x => x.Slug == slug, ct);
            if (existing is null)
            {
                existing = new Category(name, slug);
                db.Categories.Add(existing);
            }
            categoryMap[slug] = existing;
        }
        await db.SaveChangesAsync(ct);
        (string Name, string CategorySlug)[] skills =
        [
            // تقنية المعلومات / Information Technology
            ("C#", "information-technology"),
            ("TypeScript", "information-technology"),
            ("React", "information-technology"),
            ("ASP.NET Core", "information-technology"),
            ("Git & GitHub", "information-technology"),

            // البيانات والبحث / Data & Research
            ("SQL", "data-research"),
            ("تحليل البيانات / Data Analysis", "data-research"),
            ("Python", "data-research"),
            ("إحصاء ورسوم بيانية / Data Visualization", "data-research"),

            // الأعمال والإدارة / Business & Management
            ("إدارة المشاريع / Project Management", "business-management"),
            ("التواصل / Communication", "business-management"),
            ("تحليل الأعمال / Business Analysis", "business-management"),

            // التصميم والإبداع / Design & Creative
            ("تصميم UI / UX Design", "design-creative"),
            ("Figma", "design-creative"),

            // التسويق / Marketing
            ("التسويق الرقمي / Digital Marketing", "marketing"),
            ("تحسين محركات البحث / SEO", "marketing"),
            ("إدارة المحتوى / Content Marketing", "marketing"),

            // الهندسة / Engineering
            ("AutoCAD", "engineering"),
            ("SOLIDWORKS", "engineering"),
            ("إدارة المواقع والجودة / Engineering & QA", "engineering"),

            // الموارد البشرية / Human Resources
            ("التوظيف واستقطاب المواهب / Talent Acquisition", "human-resources"),
            ("إدارة الأداء / Performance Management", "human-resources"),
            ("شؤون العاملين / HR Operations", "human-resources"),

            // مهارات عامة / General Skills (available for every job and internship)
            ("التواصل / Communication", "general-skills"),
            ("العمل الجماعي / Teamwork", "general-skills"),
            ("حل المشكلات / Problem Solving", "general-skills"),
            ("إدارة الوقت / Time Management", "general-skills"),
            ("التفكير النقدي / Critical Thinking", "general-skills"),
            ("المرونة والتكيف / Adaptability", "general-skills"),
            ("الاهتمام بالتفاصيل / Attention to Detail", "general-skills"),
            ("أخلاقيات العمل / Work Ethic", "general-skills")
        ];
        foreach (var (skillName, categorySlug) in skills)
        {
            if (!categoryMap.TryGetValue(categorySlug, out var category)) continue;
            if (!await db.Skills.AnyAsync(x => x.Name == skillName && x.CategoryId == category.Id, ct))
            {
                db.Skills.Add(new Skill(skillName, category.Id));
            }
        }

        await db.SaveChangesAsync(ct);
        await demoData.SeedAsync(ct);
        logger.LogInformation("Career Bridge roles and starter taxonomy are ready.");
    }
}
