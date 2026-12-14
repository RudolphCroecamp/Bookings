
using Bookings.Entities.Models;

namespace Bookings.Entities.Dtos.Loyalty
{
    public class LoyaltyProgramDto
    {
        public int Id { get; set; }

        public Guid BusinessId { get; set; }

        public string Name { get; set; } = string.Empty;

        public bool IsActive { get; set; }

        public int RequiredVisits { get; set; }

        public RewardType RewardType { get; set; }

        public decimal? RewardValue { get; set; }

        public string RewardDescription { get; set; } = string.Empty;

        public int? ExpiryDays { get; set; }

        public LoyaltyQualificationType QualificationType { get; set; }

        public List<int> QualifyingServiceIds { get; set; } = new();

        public int? RewardServiceId { get; set; }

        public DateTime CreatedAt { get; set; }

        public DateTime UpdatedAt { get; set; }
    }
}
