
using System.ComponentModel.DataAnnotations;

namespace Bookings.Entities.Models
{
    public class RefreshToken
    {
        [Key]
        public Guid RefreshTokenId { get; set; } = Guid.NewGuid();

        [Required]
        public Guid UserId { get; set; }

        // Store a hash of the refresh token, not the raw token.
        [Required]
        public string TokenHash { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime ExpiresAt { get; set; }

        public DateTime? RevokedAt { get; set; }

        public bool IsRevoked => RevokedAt.HasValue;

        // Relationship
        public User User { get; set; } = null!;
    }
}
