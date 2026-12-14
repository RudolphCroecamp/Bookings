using Bookings.Entities.Models;

namespace Bookings.Entities.Dtos.Loyalty
{
    public class LoyaltyCustomerDto
    {
        public string CustomerPhone { get; set; } = string.Empty;

        public bool ProgramActive { get; set; }

        public int TotalCompletedVisits { get; set; }

        public int RequiredVisits { get; set; }

        // Progress towards the next reward.
        public int Progress { get; set; }

        public int VisitsRemaining { get; set; }

        public bool HasAvailableReward { get; set; }

        public List<CustomerRewardDto> AvailableRewards { get; set; } = new();

        public List<CustomerRewardDto> RewardHistory { get; set; } = new();
    }

    
}