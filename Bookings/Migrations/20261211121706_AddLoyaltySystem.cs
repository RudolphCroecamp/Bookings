using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Bookings.Migrations
{
    /// <inheritdoc />
    public partial class AddLoyaltySystem : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Appointments_BusinessId",
                table: "Appointments");

            migrationBuilder.AddColumn<string>(
                name: "NormalizedCustomerPhone",
                table: "Appointments",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateTable(
                name: "LoyaltyPrograms",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    BusinessId = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    RequiredVisits = table.Column<int>(type: "integer", nullable: false),
                    RewardType = table.Column<int>(type: "integer", nullable: false),
                    RewardValue = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: true),
                    RewardDescription = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    ExpiryDays = table.Column<int>(type: "integer", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LoyaltyPrograms", x => x.Id);
                    table.ForeignKey(
                        name: "FK_LoyaltyPrograms_Businesses_BusinessId",
                        column: x => x.BusinessId,
                        principalTable: "Businesses",
                        principalColumn: "BusinessId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "CustomerRewards",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    BusinessId = table.Column<Guid>(type: "uuid", nullable: false),
                    LoyaltyProgramId = table.Column<int>(type: "integer", nullable: false),
                    CustomerPhone = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    VisitMilestone = table.Column<int>(type: "integer", nullable: false),
                    RewardDescription = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    RewardType = table.Column<int>(type: "integer", nullable: false),
                    RewardValue = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: true),
                    EarnedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ExpiresAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    RedeemedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    RedeemedAppointmentId = table.Column<int>(type: "integer", nullable: true),
                    Status = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CustomerRewards", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CustomerRewards_Appointments_RedeemedAppointmentId",
                        column: x => x.RedeemedAppointmentId,
                        principalTable: "Appointments",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_CustomerRewards_Businesses_BusinessId",
                        column: x => x.BusinessId,
                        principalTable: "Businesses",
                        principalColumn: "BusinessId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CustomerRewards_LoyaltyPrograms_LoyaltyProgramId",
                        column: x => x.LoyaltyProgramId,
                        principalTable: "LoyaltyPrograms",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Appointments_BusinessId_NormalizedCustomerPhone_Status",
                table: "Appointments",
                columns: new[] { "BusinessId", "NormalizedCustomerPhone", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_CustomerRewards_BusinessId_CustomerPhone_Status",
                table: "CustomerRewards",
                columns: new[] { "BusinessId", "CustomerPhone", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_CustomerRewards_BusinessId_LoyaltyProgramId_CustomerPhone_V~",
                table: "CustomerRewards",
                columns: new[] { "BusinessId", "LoyaltyProgramId", "CustomerPhone", "VisitMilestone" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CustomerRewards_LoyaltyProgramId",
                table: "CustomerRewards",
                column: "LoyaltyProgramId");

            migrationBuilder.CreateIndex(
                name: "IX_CustomerRewards_RedeemedAppointmentId",
                table: "CustomerRewards",
                column: "RedeemedAppointmentId");

            migrationBuilder.CreateIndex(
                name: "IX_LoyaltyPrograms_BusinessId",
                table: "LoyaltyPrograms",
                column: "BusinessId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CustomerRewards");

            migrationBuilder.DropTable(
                name: "LoyaltyPrograms");

            migrationBuilder.DropIndex(
                name: "IX_Appointments_BusinessId_NormalizedCustomerPhone_Status",
                table: "Appointments");

            migrationBuilder.DropColumn(
                name: "NormalizedCustomerPhone",
                table: "Appointments");

            migrationBuilder.CreateIndex(
                name: "IX_Appointments_BusinessId",
                table: "Appointments",
                column: "BusinessId");
        }
    }
}
