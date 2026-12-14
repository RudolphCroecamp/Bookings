
using Bookings.Entities.Dtos;
using Bookings.Entities.Models;
using Bookings.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace Bookings.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class BusinessController : ControllerBase
    {
        private readonly BusinessService _businessService;

        public BusinessController(BusinessService businessService)
        {
            _businessService = businessService;
        }

        // GET: api/business?page=1&limit=10
        [HttpGet]
        public async Task<ActionResult<List<BusinessResponseDto>>> GetAllBusinesses(
            [FromQuery] PaginationDto pagination)
        {
            if (!TryGetOwnerId(out Guid ownerId))
                return Unauthorized("Invalid user authentication.");

            var businesses = await _businessService.GetAllBusinesses(
                ownerId, pagination);

            return Ok(businesses);
        }

        // GET: api/business/{businessId}
        [HttpGet("{businessId:guid}")]
        public async Task<ActionResult<BusinessResponseDto>> GetBusinessById(
            Guid businessId)
        {
            if (!TryGetOwnerId(out Guid ownerId))
                return Unauthorized("Invalid user authentication.");

            try
            {
                var business = await _businessService.GetbusinessById(
                    businessId, ownerId);

                return Ok(business);
            }
            catch (InvalidOperationException)
            {
                return NotFound("Business not found.");
            }
        }

        // GET: api/business/my-businesses
        [HttpGet("my-businesses")]
        public async Task<ActionResult<List<BusinessResponseDto>>> GetMyBusinesses()
        {
            if (!TryGetOwnerId(out Guid ownerId))
                return Unauthorized("Invalid user authentication.");

            var businesses = await _businessService.GetMyBusinesses(ownerId);

            return Ok(businesses);
        }

        // POST: api/business
        [HttpPost]
        public async Task<ActionResult<BusinessResponseDto>> CreateBusiness(
            [FromBody] BusinessDto dto)
        {
            if (!TryGetOwnerId(out Guid ownerId))
                return Unauthorized("Invalid user authentication.");

            try
            {
                var business = await _businessService.CreateBusiness(
                    dto, ownerId);

                return CreatedAtAction(
                    nameof(GetBusinessById),
                    new { businessId = business.BusinessId },
                    business);
            }
            catch (KeyNotFoundException ex)
            {
                return Unauthorized(ex.Message);
            }
        }

        // PUT: api/business/{businessId}
        [HttpPut("{businessId:guid}")]
        public async Task<ActionResult<Business>> UpdateBusiness(
            Guid businessId,
            [FromBody] UpdateBusinessDto dto)
        {
            if (!TryGetOwnerId(out Guid ownerId))
                return Unauthorized("Invalid user authentication.");

            try
            {
                var business = await _businessService.UpdateBusiness(
                    businessId, ownerId, dto);

                return Ok(business);
            }
            catch (InvalidOperationException)
            {
                return NotFound("Business not found.");
            }
        }

        // PUT: api/business/{businessId}/operating-hours
        [HttpPut("{businessId:guid}/operating-hours")]
        public async Task<IActionResult> UpdateOperatingHours(
            Guid businessId,
            [FromBody] List<OperatingHoursDto> hours)
        {
            if (!TryGetOwnerId(out Guid ownerId))
                return Unauthorized("Invalid user authentication.");

            try
            {
                var updated = await _businessService.UpdateOperatingHours(
                    businessId, ownerId, hours);

                if (!updated)
                    return NotFound("Business not found.");

                return Ok("Operating hours updated successfully.");
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // GET: api/business/{businessId}/operating-hours
        [HttpGet("{businessId:guid}/operating-hours")]
        public async Task<ActionResult<List<OperatingHoursResponseDto>>> GetOperatingHours(
            Guid businessId)
        {
            if (!TryGetOwnerId(out Guid ownerId))
                return Unauthorized("Invalid user authentication.");

            try
            {
                var hours = await _businessService.GetOperatingHours(
                    businessId, ownerId);

                return Ok(hours);
            }
            catch (InvalidOperationException)
            {
                return NotFound("Business not found.");
            }
        }

        // PUT: api/business/{businessId}/services
        [HttpPut("{businessId:guid}/services")]
        public async Task<IActionResult> UpdateServices(
            Guid businessId,
            [FromBody] List<UpdateServiceDto> services)
        {
            if (!TryGetOwnerId(out Guid ownerId))
                return Unauthorized("Invalid user authentication.");

            try
            {
                var updated = await _businessService.UpdateServices(
                    businessId, ownerId, services);

                if (!updated)
                    return NotFound("Business not found.");

                return Ok("Services updated successfully.");
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // GET: api/business/{businessId}/services
        [HttpGet("{businessId:guid}/services")]
        public async Task<ActionResult<List<ServiceResponseDto>>> GetServices(
            Guid businessId)
        {
            if (!TryGetOwnerId(out Guid ownerId))
                return Unauthorized("Invalid user authentication.");

            try
            {
                var services = await _businessService.GetServices(
                    businessId, ownerId);

                return Ok(services);
            }
            catch (InvalidOperationException)
            {
                return NotFound("Business not found.");
            }
        }

        // DELETE: api/business/{businessId}/services/{serviceId}
        [HttpDelete("{businessId:guid}/services/{serviceId:int}")]
        public async Task<IActionResult> DeactivateService(
            Guid businessId,
            int serviceId)
        {
            if (!TryGetOwnerId(out Guid ownerId))
                return Unauthorized("Invalid user authentication.");

            var deactivated = await _businessService.DeactivateService(
                businessId, ownerId, serviceId);

            if (!deactivated)
                return NotFound("Business or service not found.");

            return Ok("Service deactivated successfully.");
        }

        // Extract authenticated owner's ID from JWT.
        private bool TryGetOwnerId(out Guid ownerId)
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            return Guid.TryParse(userIdClaim, out ownerId);
        }
    }
}
