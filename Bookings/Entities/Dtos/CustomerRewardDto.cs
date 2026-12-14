using Bookings.Entities.Models;

namespace Bookings.Entities.Dtos
{
    public class CustomerRewardDto
    {
        public int Id { get; set; }

        public string RewardDescription { get; set; } = string.Empty;

        public RewardType RewardType { get; set; }

        public decimal? RewardValue { get; set; }

        public int VisitMilestone { get; set; }

        public DateTime EarnedAt { get; set; }

        public DateTime? ExpiresAt { get; set; }

        public DateTime? RedeemedAt { get; set; }

        public RewardStatus Status { get; set; }
    }
}
