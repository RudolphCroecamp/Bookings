
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace Bookings.Services
{
    public interface IWhatsAppService
    {
        Task SendTextMessageAsync(
            string recipientPhone,
            string message,
            CancellationToken cancellationToken = default);
    }

    public class WhatsAppService : IWhatsAppService
    {
        private readonly HttpClient _httpClient;
        private readonly IConfiguration _configuration;
        private readonly ILogger<WhatsAppService> _logger;

        public WhatsAppService(
            HttpClient httpClient,
            IConfiguration configuration,
            ILogger<WhatsAppService> logger)
        {
            _httpClient = httpClient;
            _configuration = configuration;
            _logger = logger;
        }

        public async Task SendTextMessageAsync(
            string recipientPhone,
            string message,
            CancellationToken cancellationToken = default)
        {
            var accessToken =
                _configuration["WhatsApp:AccessToken"];

            var phoneNumberId =
                _configuration["WhatsApp:PhoneNumberId"];

            var apiVersion =
                _configuration["WhatsApp:ApiVersion"];

            if (string.IsNullOrWhiteSpace(accessToken))
                throw new InvalidOperationException(
                    "WhatsApp access token is not configured.");

            if (string.IsNullOrWhiteSpace(phoneNumberId))
                throw new InvalidOperationException(
                    "WhatsApp phone number ID is not configured.");

            if (string.IsNullOrWhiteSpace(apiVersion))
                throw new InvalidOperationException(
                    "WhatsApp API version is not configured.");

            if (string.IsNullOrWhiteSpace(recipientPhone))
                throw new ArgumentException(
                    "Recipient phone number is required.");

            if (string.IsNullOrWhiteSpace(message))
                throw new ArgumentException(
                    "Message content is required.");

            // Meta expects the recipient number in international
            // format without spaces or the leading plus sign.
            recipientPhone = recipientPhone
                .Trim()
                .Replace("+", "")
                .Replace(" ", "")
                .Replace("-", "");

            var url =
                $"https://graph.facebook.com/{apiVersion}/{phoneNumberId}/messages";

            var payload = new
            {
                messaging_product = "whatsapp",
                recipient_type = "individual",
                to = recipientPhone,
                type = "text",
                text = new
                {
                    preview_url = false,
                    body = message
                }
            };

            using var request = new HttpRequestMessage(
                HttpMethod.Post,
                url);

            request.Headers.Authorization =
                new AuthenticationHeaderValue(
                    "Bearer",
                    accessToken);

            request.Content = JsonContent.Create(payload);

            using var response = await _httpClient.SendAsync(
                request,
                cancellationToken);

            var responseBody = await response.Content.ReadAsStringAsync(
                cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError(
                    "WhatsApp message failed. Status: {StatusCode}. Response: {Response}",
                    response.StatusCode,
                    responseBody);

                throw new HttpRequestException(
                    $"WhatsApp message failed: {responseBody}");
            }

            _logger.LogInformation(
                "WhatsApp message successfully sent to {RecipientPhone}.",
                recipientPhone);
        }
    }
}
