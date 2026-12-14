
using Bookings.Data;
using Bookings.Entities.Dtos;
using Bookings.Entities.Models;
using Bookings.Services;
using Bookings.Services.AI;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Bookings.Controllers
{
    [ApiController]
    [Route("api/whatsapp")]
    [AllowAnonymous]
    public class WhatsAppWebhookController : ControllerBase
    {
        private readonly IConfiguration _configuration;
        private readonly ILogger<WhatsAppWebhookController> _logger;
        private readonly BookingDbContext _context;
        private readonly ConversationService _conversationService;
        private readonly GeminiService _geminiService;
        private readonly IWhatsAppService _whatsAppService;

        public WhatsAppWebhookController(
            IConfiguration configuration,
            ILogger<WhatsAppWebhookController> logger,
            BookingDbContext context,
            ConversationService conversationService,
            GeminiService geminiService,
            IWhatsAppService whatsAppService)
        {
            _configuration = configuration;
            _logger = logger;
            _context = context;
            _conversationService = conversationService;
            _geminiService = geminiService;
            _whatsAppService = whatsAppService;
        }

        // ==========================================
        // META WEBHOOK VERIFICATION
        // ==========================================

        [HttpGet("webhook")]
        public IActionResult VerifyWebhook(
            [FromQuery(Name = "hub.mode")] string? mode,
            [FromQuery(Name = "hub.verify_token")] string? verifyToken,
            [FromQuery(Name = "hub.challenge")] string? challenge)
        {
            var configuredToken =
                _configuration["WhatsApp:VerifyToken"];

            if (mode == "subscribe" &&
                !string.IsNullOrEmpty(configuredToken) &&
                verifyToken == configuredToken &&
                !string.IsNullOrEmpty(challenge))
            {
                _logger.LogInformation(
                    "WhatsApp webhook successfully verified.");

                return Content(challenge);
            }

            _logger.LogWarning(
                "WhatsApp webhook verification failed.");

            return Unauthorized();
        }

        // ==========================================
        // RECEIVE WHATSAPP MESSAGES
        // ==========================================

        [HttpPost("webhook")]
        public async Task<IActionResult> ReceiveMessage(
            [FromBody] WhatsAppWebhookDto payload,
            CancellationToken cancellationToken)
        {
            foreach (var entry in payload.Entry)
            {
                foreach (var change in entry.Changes)
                {
                    var value = change.Value;

                    if (value == null)
                        continue;

                    var phoneNumberId =
                        value.Metadata?.PhoneNumberId;

                    if (string.IsNullOrWhiteSpace(phoneNumberId))
                        continue;

                    foreach (var message in value.Messages)
                    {
                        // We currently support text messages only.
                        if (message.Type != "text" ||
                            string.IsNullOrWhiteSpace(message.Text?.Body))
                        {
                            _logger.LogInformation(
                                "Ignoring unsupported WhatsApp message type: {MessageType}",
                                message.Type);

                            continue;
                        }

                        var customerPhone = message.From;
                        var messageBody = message.Text.Body.Trim();

                        if (string.IsNullOrWhiteSpace(customerPhone))
                            continue;

                        try
                        {
                            _logger.LogInformation(
                                "Incoming WhatsApp message from {CustomerPhone} for {PhoneNumberId}",
                                customerPhone,
                                phoneNumberId);

                            // 1. Identify the business.
                            var business = await _context.Businesses
                                .FirstOrDefaultAsync(
                                    b => b.WhatsAppPhoneNumberId == phoneNumberId
                                         && b.IsActive,
                                    cancellationToken);

                            if (business == null)
                            {
                                _logger.LogWarning(
                                    "No active business is configured for WhatsApp PhoneNumberId {PhoneNumberId}",
                                    phoneNumberId);

                                continue;
                            }

                            // 2. Find or create the conversation.
                            var conversation =
                                await _conversationService.GetOrCreateAsync(
                                    business.BusinessId,
                                    customerPhone,
                                    ConversationChannel.WhatsApp,
                                    cancellationToken);

                            // 3. Save incoming customer message.
                            await _conversationService.AddMessageAsync(
                                conversation.Id,
                                "user",
                                messageBody,
                                cancellationToken);

                            // 4. Process conversation with Gemini.
                            var aiResponse =
                                await _geminiService.SendMessageAsync(
                                    business.BusinessId,
                                    conversation.Id,
                                    cancellationToken);

                            if (string.IsNullOrWhiteSpace(aiResponse))
                            {
                                aiResponse =
                                    "Sorry, I couldn't process your request. Please try again.";
                            }

                            // 5. Save AI response.
                            await _conversationService.AddMessageAsync(
                                conversation.Id,
                                "assistant",
                                aiResponse,
                                cancellationToken);

                            // 6. Send AI response through WhatsApp.
                            await _whatsAppService.SendTextMessageAsync(
                                customerPhone,
                                aiResponse,
                                cancellationToken);

                            _logger.LogInformation(
                                "AI response successfully sent to {CustomerPhone}. Conversation: {ConversationId}",
                                customerPhone,
                                conversation.Id);
                        }
                        catch (Exception ex)
                        {
                            _logger.LogError(
                                ex,
                                "Failed to process WhatsApp message {MessageId}",
                                message.Id);

                            // Return an error so Meta can retry delivery.
                            return StatusCode(500);
                        }
                    }
                }
            }

            return Ok();
        }
    }
}
