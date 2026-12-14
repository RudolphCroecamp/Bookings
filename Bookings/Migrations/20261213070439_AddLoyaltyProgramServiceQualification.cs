using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Bookings.Migrations
{
    /// <inheritdoc />
    public partial class AddLoyaltyProgramServiceQualification : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "QualificationType",
                table: "LoyaltyPrograms",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "RewardServiceId",
                table: "LoyaltyPrograms",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ServiceId",
                table: "Appointments",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "LoyaltyProgramServices",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    LoyaltyProgramId = table.Column<int>(type: "integer", nullable: false),
                    ServiceId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LoyaltyProgramServices", x => x.Id);
                    table.ForeignKey(
                        name: "FK_LoyaltyProgramServices_LoyaltyPrograms_LoyaltyProgramId",
                        column: x => x.LoyaltyProgramId,
                        principalTable: "LoyaltyPrograms",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_LoyaltyProgramServices_Services_ServiceId",
                        column: x => x.ServiceId,
                        principalTable: "Services",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_LoyaltyPrograms_RewardServiceId",
                table: "LoyaltyPrograms",
                column: "RewardServiceId");

            migrationBuilder.CreateIndex(
                name: "IX_Appointments_ServiceId",
                table: "Appointments",
                column: "ServiceId");

            migrationBuilder.CreateIndex(
                name: "IX_LoyaltyProgramServices_LoyaltyProgramId_ServiceId",
                table: "LoyaltyProgramServices",
                columns: new[] { "LoyaltyProgramId", "ServiceId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_LoyaltyProgramServices_ServiceId",
                table: "LoyaltyProgramServices",
                column: "ServiceId");

            migrationBuilder.AddForeignKey(
                name: "FK_Appointments_Services_ServiceId",
                table: "Appointments",
                column: "ServiceId",
                principalTable: "Services",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_LoyaltyPrograms_Services_RewardServiceId",
                table: "LoyaltyPrograms",
                column: "RewardServiceId",
                principalTable: "Services",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Appointments_Services_ServiceId",
                table: "Appointments");

            migrationBuilder.DropForeignKey(
                name: "FK_LoyaltyPrograms_Services_RewardServiceId",
                table: "LoyaltyPrograms");

            migrationBuilder.DropTable(
                name: "LoyaltyProgramServices");

            migrationBuilder.DropIndex(
                name: "IX_LoyaltyPrograms_RewardServiceId",
                table: "LoyaltyPrograms");

            migrationBuilder.DropIndex(
                name: "IX_Appointments_ServiceId",
                table: "Appointments");

            migrationBuilder.DropColumn(
                name: "QualificationType",
                table: "LoyaltyPrograms");

            migrationBuilder.DropColumn(
                name: "RewardServiceId",
                table: "LoyaltyPrograms");

            migrationBuilder.DropColumn(
                name: "ServiceId",
                table: "Appointments");
        }
    }
}
