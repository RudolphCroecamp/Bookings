
namespace Bookings.Entities.Models
{
    public class LoyaltyProgram
    {
        public int Id { get; set; }

        public Guid BusinessId { get; set; }

        public string Name { get; set; } = "Loyalty Rewards";

        public bool IsActive { get; set; } = false;

        public int RequiredVisits { get; set; }

        public RewardType RewardType { get; set; }

        public decimal? RewardValue { get; set; }

        public string RewardDescription { get; set; } = string.Empty;

        // Null means rewards never expire.
        public int? ExpiryDays { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        public Business Business { get; set; } = null!;

        public ICollection<CustomerReward> Rewards { get; set; } = new List<CustomerReward>();

        public LoyaltyQualificationType QualificationType { get; set; } = LoyaltyQualificationType.AllServices;

        public ICollection<LoyaltyProgramService> QualifyingServices { get; set; } = new List<LoyaltyProgramService>();

        public int? RewardServiceId { get; set; }

        public Service? RewardService { get; set; }
    }

    public enum RewardType
    {
        Custom = 0,
        FreeService = 1,
        PercentageDiscount = 2,
        FixedDiscount = 3
    }

    public enum LoyaltyQualificationType
    {
        AllServices = 0,
        SelectedServices = 1
    }
}
