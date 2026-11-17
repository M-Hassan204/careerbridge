using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CareerBridge.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class UniversityStudentIdAndRosterRemoval : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_JobSeekerProfiles_UniversityId",
                table: "JobSeekerProfiles");

            migrationBuilder.AddColumn<string>(
                name: "UniversityStudentId",
                table: "JobSeekerProfiles",
                type: "nvarchar(80)",
                maxLength: 80,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_JobSeekerProfiles_UniversityId_UniversityStudentId",
                table: "JobSeekerProfiles",
                columns: new[] { "UniversityId", "UniversityStudentId" },
                unique: true,
                filter: "[UniversityId] IS NOT NULL AND [UniversityStudentId] IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_JobSeekerProfiles_UniversityId_UniversityStudentId",
                table: "JobSeekerProfiles");

            migrationBuilder.DropColumn(
                name: "UniversityStudentId",
                table: "JobSeekerProfiles");

            migrationBuilder.CreateIndex(
                name: "IX_JobSeekerProfiles_UniversityId",
                table: "JobSeekerProfiles",
                column: "UniversityId");
        }
    }
}
