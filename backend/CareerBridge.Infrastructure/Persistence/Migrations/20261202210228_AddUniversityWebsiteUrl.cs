using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CareerBridge.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddUniversityWebsiteUrl : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "WebsiteUrl",
                table: "Universities",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Gender",
                table: "JobSeekerProfiles",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "WebsiteUrl",
                table: "Universities");

            migrationBuilder.DropColumn(
                name: "Gender",
                table: "JobSeekerProfiles");
        }
    }
}
