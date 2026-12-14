namespace Bookings.Entities.Dtos
{
    public class OperatingHoursDto
    {
        public DayOfWeek DayOfWeek { get; set; }

        public TimeOnly? OpeningTime { get; set; }

        public TimeOnly? ClosingTime { get; set; }

        public bool IsClosed { get; set; }
    }
}
