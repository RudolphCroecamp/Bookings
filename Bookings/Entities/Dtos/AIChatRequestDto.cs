using System.ComponentModel.DataAnnotations;

namespace Bookings.Entities.Dtos
{
    public class AIChatRequestDto
    {
        [Required]
        public Guid BusinessId { get; set; }

        [Required]
        [MaxLength(20)]
        public string CustomerPhone { get; set; } = string.Empty;

        [Required]
        [MaxLength(2000)]
        public string Message { get; set; } = string.Empty;
    }
}