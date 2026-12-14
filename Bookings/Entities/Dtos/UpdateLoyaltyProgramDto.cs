
using System.ComponentModel.DataAnnotations;
using Bookings.Entities.Models;

namespace Bookings.Entities.Dtos.Loyalty
{
    public class UpdateLoyaltyProgramDto
    {
        [Required]
        [StringLength(100, MinimumLength = 2)]
        public string Name { get; set; } = "Loyalty Rewards";

        public bool IsActive { get; set; }

        [Range(1, 1000)]
        public int RequiredVisits { get; set; }

        [Required]
        [EnumDataType(typeof(RewardType))]
        public RewardType RewardType { get; set; }

        [Range(0.01, 1000000)]
        public decimal? RewardValue { get; set; }

        [Required]
        [StringLength(500, MinimumLength = 2)]
        public string RewardDescription { get; set; } = string.Empty;

        // Null means rewards never expire.
        [Range(1, 3650)]
        public int? ExpiryDays { get; set; }

        // Determines which appointments count towards loyalty.
        [Required]
        [EnumDataType(typeof(LoyaltyQualificationType))]
        public LoyaltyQualificationType QualificationType { get; set; }
            = LoyaltyQualificationType.AllServices;

        // Only used when QualificationType is SelectedServices.
        public List<int> QualifyingServiceIds { get; set; } = new();

        // Service awarded when RewardType is FreeService.
        public int? RewardServiceId { get; set; }
    }
}
