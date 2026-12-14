namespace Bookings.Entities.Dtos
{

    public class OperatingHoursResponseDto
    {
        public int Id { get; set; }

        public DayOfWeek DayOfWeek { get; set; }

        public TimeOnly? OpeningTime { get; set; }

        public TimeOnly? ClosingTime { get; set; }

        public bool IsClosed { get; set; }
    }

}
