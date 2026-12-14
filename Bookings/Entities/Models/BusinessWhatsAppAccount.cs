using System.ComponentModel.DataAnnotations;

namespace Bookings.Entities.Models
{
    public class BusinessWhatsAppAccount
    {
        public int Id { get; set; }

        public Guid BusinessId { get; set; }

        public Business Business { get; set; } = null!;

        [Required]
        public string PhoneNumberId { get; set; } = string.Empty;

        public string? WhatsAppBusinessAccountId { get; set; }

        public string? DisplayPhoneNumber { get; set; }

        public string? AccessTokenEncrypted { get; set; }

        public bool IsConnected { get; set; } = false;

        public DateTime? ConnectedAt { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }
}
