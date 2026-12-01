using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CareerBridge.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddCategoryToSkill : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Skills_Name",
                table: "Skills");

            migrationBuilder.AddColumn<Guid>(
                name: "CategoryId",
                table: "Skills",
                type: "uniqueidentifier",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.CreateIndex(
                name: "IX_Skills_CategoryId",
                table: "Skills",
                column: "CategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_Skills_CategoryId_Name",
                table: "Skills",
                columns: new[] { "CategoryId", "Name" },
                unique: true);
            migrationBuilder.Sql("""
                UPDATE [Skills]
                SET [CategoryId] = (SELECT TOP (1) [Id] FROM [Categories])
                WHERE [CategoryId] = '00000000-0000-0000-0000-000000000000'
                  AND EXISTS (SELECT 1 FROM [Categories]);

                DELETE FROM [Skills]
                WHERE [CategoryId] = '00000000-0000-0000-0000-000000000000';
             """);
            migrationBuilder.AddForeignKey(
                name: "FK_Skills_Categories_CategoryId",
                table: "Skills",
                column: "CategoryId",
                principalTable: "Categories",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Skills_Categories_CategoryId",
                table: "Skills");

            migrationBuilder.DropIndex(
                name: "IX_Skills_CategoryId",
                table: "Skills");

            migrationBuilder.DropIndex(
                name: "IX_Skills_CategoryId_Name",
                table: "Skills");

            migrationBuilder.DropColumn(
                name: "CategoryId",
                table: "Skills");

            migrationBuilder.CreateIndex(
                name: "IX_Skills_Name",
                table: "Skills",
                column: "Name",
                unique: true);
        }
    }
}
