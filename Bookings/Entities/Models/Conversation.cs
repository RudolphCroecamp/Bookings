using System.ComponentModel.DataAnnotations;

namespace Bookings.Entities.Models
{
    public class Conversation
    {
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required]
        public Guid BusinessId { get; set; }

        [Required]
        [MaxLength(20)]
        public string CustomerPhone { get; set; } = string.Empty;

        public ConversationChannel Channel { get; set; }

        // Booking information collected during the conversation.
        public int? ServiceId { get; set; }

        public DateOnly? AppointmentDate { get; set; }

        public TimeOnly? PreferredStartTime { get; set; }

        public TimeOnly? PreferredEndTime { get; set; }

        // The exact slot selected by the customer.
        public DateTime? SelectedStartTimeUtc { get; set; }

        public DateTime? SelectedEndTimeUtc { get; set; }

        public string? CustomerName { get; set; }

        // Conversation lifecycle.
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        public DateTime LastActivityAt { get; set; } = DateTime.UtcNow;

        public DateTime ExpiresAt { get; set; }

        public bool IsActive { get; set; } = true;

        // Navigation properties.
        public Business Business { get; set; } = null!;

        public ICollection<ConversationMessage> Messages { get; set; }
            = new List<ConversationMessage>();
    }
}