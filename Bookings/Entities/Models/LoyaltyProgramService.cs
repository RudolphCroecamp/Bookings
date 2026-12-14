using System.ComponentModel.DataAnnotations;

namespace Bookings.Entities.Models
{
    public class LoyaltyProgramService
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int LoyaltyProgramId { get; set; }

        [Required]
        public int ServiceId { get; set; }

        public LoyaltyProgram LoyaltyProgram { get; set; } = null!;

        public Service Service { get; set; } = null!;
    }
}
