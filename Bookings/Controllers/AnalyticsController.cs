using Bookings.Data;
using Bookings.Entities.Dtos;
using Bookings.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace Bookings.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class AnalyticsController : ControllerBase
    {
        private readonly AnalyticsService _analyticsService;
        private readonly BookingDbContext _context;

        public AnalyticsController(
            AnalyticsService analyticsService,
            BookingDbContext context)
        {
            _analyticsService = analyticsService;
            _context = context;
        }

        // GET: api/analytics/{businessId}/overview?year=2026&month=12
        [HttpGet("{businessId:guid}/overview")]
        public async Task<ActionResult<AnalyticsOverviewDto>> GetOverview(
            Guid businessId,
            [FromQuery] int? year,
            [FromQuery] int? month)
        {
            if (!await IsBusinessOwner(businessId))
            {
                return NotFound("Business not found.");
            }

            int selectedYear = year ?? DateTime.UtcNow.Year;

            if (selectedYear < 1 || selectedYear > 9998)
            {
                return BadRequest(new
                {
                    message = "Please provide a valid reporting year."
                });
            }

            if (month.HasValue && (month.Value < 1 || month.Value > 12))
            {
                return BadRequest(new
                {
                    message = "Month must be between 1 and 12."
                });
            }

            var result = await _analyticsService.GetOverviewAsync(
                businessId,
                selectedYear,
                month);

            if (result == null)
            {
                return NotFound("Business not found.");
            }

            return Ok(result);
        }

        private async Task<bool> IsBusinessOwner(Guid businessId)
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!Guid.TryParse(userIdClaim, out Guid ownerId))
            {
                return false;
            }

            return await _context.Businesses.AnyAsync(b =>
                b.BusinessId == businessId &&
                b.OwnerId == ownerId);
        }
    }
}