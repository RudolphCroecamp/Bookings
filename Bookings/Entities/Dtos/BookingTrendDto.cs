namespace Bookings.Entities.Dtos
{
    public class BookingTrendDto
    {
        public string Label { get; set; } = string.Empty;

        public DateTime PeriodStart { get; set; }

        public int TotalBookings { get; set; }

        public int CompletedAppointments { get; set; }

        public int CancelledAppointments { get; set; }
    }
}
