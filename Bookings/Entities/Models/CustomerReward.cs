
namespace Bookings.Entities.Models
{
    public class CustomerReward
    {
        public int Id { get; set; }

        public Guid BusinessId { get; set; }

        public int LoyaltyProgramId { get; set; }

        public string CustomerPhone { get; set; } = string.Empty;

        // Example: 10, 20, 30 visits.
        public int VisitMilestone { get; set; }

        // Snapshot of the reward at the time it was earned.
        public string RewardDescription { get; set; } = string.Empty;

        public RewardType RewardType { get; set; }

        public decimal? RewardValue { get; set; }

        public DateTime EarnedAt { get; set; } = DateTime.UtcNow;

        public DateTime? ExpiresAt { get; set; }

        public DateTime? RedeemedAt { get; set; }

        public int? RedeemedAppointmentId { get; set; }

        public RewardStatus Status { get; set; }
            = RewardStatus.Available;

        public LoyaltyProgram LoyaltyProgram { get; set; } = null!;

        public Business Business { get; set; } = null!;

        public Appointment? RedeemedAppointment { get; set; }
    }

    public enum RewardStatus
    {
        Available = 0,
        Redeemed = 1,
        Expired = 2
    }
}
