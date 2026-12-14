namespace Bookings.Entities.Models
{
    public class OperatingHours
    {
        public int Id { get; set; }

        public Guid BusinessId { get; set; } = Guid.Empty;

        public DayOfWeek DayOfWeek { get; set; }

        public TimeOnly? OpeningTime { get; set; }

        public TimeOnly? ClosingTime { get; set; }

        public bool IsClosed { get; set; }

        // Navigation property
        public Business Business { get; set; } = null!;
    }
}
