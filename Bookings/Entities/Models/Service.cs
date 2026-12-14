using System.ComponentModel.DataAnnotations;

namespace Bookings.Entities.Models
{
    public class Service
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public Guid BusinessId { get; set; }

        [Required, MinLength(2), MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        [Required, MaxLength(250), MinLength(2)]
        public string? Description { get; set; }

        [Required, Range(0, double.MaxValue, ErrorMessage = "Price must be a positive value.")]
        public decimal Price { get; set; }

        // Duration of the service in minutes
        [Required, Range(1, int.MaxValue, ErrorMessage = "Duration must be a positive value.")]
        public int DurationMinutes { get; set; }

        public bool IsActive { get; set; } = true;

        // Navigation property
        public Business Business { get; set; } = null!;
    }
}
