namespace Bookings.Entities.Dtos
{
    public class ServiceAnalyticsDto
    {
        public int? ServiceId { get; set; }

        public string ServiceName { get; set; } = string.Empty;

        public int TotalBookings { get; set; }

        public int CompletedAppointments { get; set; }
    }
}
