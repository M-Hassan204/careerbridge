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
            ("الموارد البشرية / Human Resources", "human-resources")
        ];
        foreach (var (name, slug) in categories)
            if (!await db.Categories.AnyAsync(x => x.Slug == slug, ct)) db.Categories.Add(new Category(name, slug));
        var skillNames = new[] { "C#", "TypeScript", "React", "SQL", "تحليل البيانات / Data Analysis", "التواصل / Communication", "إدارة المشاريع / Project Management", "تصميم UX / UX Design" };
        foreach (var name in skillNames)
            if (!await db.Skills.AnyAsync(x => x.Name == name, ct)) db.Skills.Add(new Skill(name));
        await db.SaveChangesAsync(ct);
        await demoData.SeedAsync(ct);
        logger.LogInformation("Career Bridge roles and starter taxonomy are ready.");
    }
}
