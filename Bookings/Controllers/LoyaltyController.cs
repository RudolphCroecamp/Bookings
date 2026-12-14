
using Bookings.Data;
using Bookings.Entities.Dtos.Loyalty;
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
    public class LoyaltyController : ControllerBase
    {
        private readonly LoyaltyService _loyaltyService;
        private readonly BookingDbContext _context;

        public LoyaltyController(
            LoyaltyService loyaltyService,
            BookingDbContext context)
        {
            _loyaltyService = loyaltyService;
            _context = context;
        }

        // GET: api/loyalty/{businessId}
        [HttpGet("{businessId:guid}")]
        public async Task<ActionResult<LoyaltyProgramDto>> GetProgram(Guid businessId)
        {
            if (!await IsBusinessOwner(businessId))
            {
                return NotFound("Business not found.");
            }

            var program = await _loyaltyService.GetProgramAsync(businessId);

            if (program == null)
            {
                return NotFound("No loyalty programme has been configured.");
            }

            return Ok(program);
        }

        // PUT: api/loyalty/{businessId}
        [HttpPut("{businessId:guid}")]
        public async Task<ActionResult<LoyaltyProgramDto>> UpdateProgram(Guid businessId, [FromBody] UpdateLoyaltyProgramDto dto)
        {
            if (!await IsBusinessOwner(businessId))
            {
                return NotFound("Business not found.");
            }

            try
            {
                var program = await _loyaltyService.UpdateProgramAsync(
                    businessId,
                    dto);

                return Ok(program);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }

        // Verify that the authenticated user owns the business.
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


        // GET: api/loyalty/{businessId}/customers/{phoneNumber}
        [HttpGet("{businessId:guid}/customers/{phoneNumber}")]
        public async Task<ActionResult<LoyaltyCustomerDto>> GetCustomerLoyalty(
            Guid businessId,
            string phoneNumber)
        {
            if (!await IsBusinessOwner(businessId))
            {
                return NotFound("Business not found.");
            }

            try
            {
                var customer = await _loyaltyService.GetCustomerLoyaltyAsync(
                    businessId,
                    phoneNumber);

                if (customer == null)
                {
                    return NotFound("No loyalty programme has been configured.");
                }

                return Ok(customer);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
