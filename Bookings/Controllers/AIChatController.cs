
using Bookings.Data;
using Bookings.Entities.Dtos;
using Bookings.Entities.Models;
using Bookings.Services;
using Bookings.Services.AI;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace Bookings.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class AIChatController : ControllerBase
    {
        private readonly GeminiService _geminiService;
        private readonly ConversationService _conversationService;
        private readonly BookingDbContext _context;
        private readonly ILogger<AIChatController> _logger;

        public AIChatController(
            GeminiService geminiService,
            ConversationService conversationService,
            BookingDbContext context,
            ILogger<AIChatController> logger)
        {
            _geminiService = geminiService;
            _conversationService = conversationService;
            _context = context;
            _logger = logger;
        }

        [HttpPost("test")]
        public async Task<IActionResult> TestGemini(
            [FromBody] AIChatRequestDto request,
            CancellationToken cancellationToken)
        {
            try
            {
                var ownerClaim = User.FindFirstValue(
                    ClaimTypes.NameIdentifier);

                if (!Guid.TryParse(ownerClaim, out var ownerId))
                    return Unauthorized();

                var ownsBusiness = await _context.Businesses
                    .AnyAsync(
                        b => b.BusinessId == request.BusinessId &&
                             b.OwnerId == ownerId &&
                             b.IsActive,
                        cancellationToken);

                if (!ownsBusiness)
                    return NotFound("Business not found.");

                if (string.IsNullOrWhiteSpace(request.CustomerPhone))
                {
                    return BadRequest(new
                    {
                        message = "Customer phone number is required."
                    });
                }

                // Find or create this customer's conversation.
                var conversation =
                    await _conversationService.GetOrCreateAsync(
                        request.BusinessId,
                        request.CustomerPhone,
                        ConversationChannel.Test,
                        cancellationToken);

                // Save the customer's incoming message.
                await _conversationService.AddMessageAsync(
                    conversation.Id,
                    "user",
                    request.Message,
                    cancellationToken);

                // Generate a response using the saved conversation history.
                var response = await _geminiService.SendMessageAsync(
                    request.BusinessId,
                    conversation.Id,
                    cancellationToken);

                // Save the assistant's response.
                await _conversationService.AddMessageAsync(
                    conversation.Id,
                    "assistant",
                    response,
                    cancellationToken);

                return Ok(new
                {
                    success = true,
                    conversationId = conversation.Id,
                    response
                });
            }
            catch (HttpRequestException ex)
            {
                _logger.LogError(ex, "Gemini HTTP request failed.");

                return StatusCode(502, new
                {
                    message = "Unable to communicate with the AI service."
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "AI chat request failed.");

                return StatusCode(500, new
                {
                    message = "An error occurred while processing your message."
                });
            }
        }
    }
}
