using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CareerBridge.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class UniversityAffiliationAndReferrals : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "UniversityAffiliationStatus",
                table: "JobSeekerProfiles",
                type: "nvarchar(24)",
                maxLength: 24,
                nullable: false,
                defaultValue: "NotRequested");

            migrationBuilder.AddColumn<bool>(
                name: "UniversityReferralConsent",
                table: "JobSeekerProfiles",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "UniversityRequestedAt",
                table: "JobSeekerProfiles",
                type: "datetimeoffset",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "UniversityReviewNote",
                table: "JobSeekerProfiles",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "UniversityReviewedAt",
                table: "JobSeekerProfiles",
                type: "datetimeoffset",
                nullable: true);

            migrationBuilder.Sql("""
                UPDATE [JobSeekerProfiles]
                SET [UniversityAffiliationStatus] = N'Pending', [UniversityRequestedAt] = [CreatedAt]
                WHERE [UniversityId] IS NOT NULL AND [UniversityRecommendationsConsent] = 1;
                """);

            migrationBuilder.CreateTable(
                name: "UniversityStudentReferrals",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UniversityId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    JobId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ProfileId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CreatedByUserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    RecruiterReviewedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true),
                    RecruiterReason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    StudentRespondedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true),
                    ApplicationId = table.Column<Guid>(type: "uniqueidentifier", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UniversityStudentReferrals", x => x.Id);
                    table.ForeignKey(
                        name: "FK_UniversityStudentReferrals_AspNetUsers_CreatedByUserId",
                        column: x => x.CreatedByUserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_UniversityStudentReferrals_JobApplications_ApplicationId",
                        column: x => x.ApplicationId,
                        principalTable: "JobApplications",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_UniversityStudentReferrals_JobSeekerProfiles_ProfileId",
                        column: x => x.ProfileId,
                        principalTable: "JobSeekerProfiles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_UniversityStudentReferrals_Jobs_JobId",
                        column: x => x.JobId,
                        principalTable: "Jobs",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_UniversityStudentReferrals_Universities_UniversityId",
                        column: x => x.UniversityId,
                        principalTable: "Universities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_UniversityStudentReferrals_ApplicationId",
                table: "UniversityStudentReferrals",
                column: "ApplicationId",
                unique: true,
                filter: "[ApplicationId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_UniversityStudentReferrals_CreatedByUserId",
                table: "UniversityStudentReferrals",
                column: "CreatedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_UniversityStudentReferrals_JobId_ProfileId",
                table: "UniversityStudentReferrals",
                columns: new[] { "JobId", "ProfileId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_UniversityStudentReferrals_ProfileId",
                table: "UniversityStudentReferrals",
                column: "ProfileId");

            migrationBuilder.CreateIndex(
                name: "IX_UniversityStudentReferrals_UniversityId_Status_CreatedAt",
                table: "UniversityStudentReferrals",
                columns: new[] { "UniversityId", "Status", "CreatedAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "UniversityStudentReferrals");

            migrationBuilder.DropColumn(
                name: "UniversityAffiliationStatus",
                table: "JobSeekerProfiles");

            migrationBuilder.DropColumn(
                name: "UniversityReferralConsent",
                table: "JobSeekerProfiles");

            migrationBuilder.DropColumn(
                name: "UniversityRequestedAt",
                table: "JobSeekerProfiles");

            migrationBuilder.DropColumn(
                name: "UniversityReviewNote",
                table: "JobSeekerProfiles");

            migrationBuilder.DropColumn(
                name: "UniversityReviewedAt",
                table: "JobSeekerProfiles");
        }
    }
}
