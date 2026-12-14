using System.ComponentModel.DataAnnotations;

namespace Bookings.Entities.Dtos
{
    public class UpdateServiceDto
    {
        [Required]
        public int Id { get; set; }//leave at 0, for new services, otherwise set to the existing service ID for updates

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
    }
}
