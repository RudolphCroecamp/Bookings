namespace Bookings.Entities.Dtos
{
    public class AnalyticsOverviewDto
    {
        public Guid BusinessId { get; set; }

        public int Year { get; set; }

        // Null means a full-year report.
        public int? Month { get; set; }

        public DateTime PeriodStart { get; set; }

        // Exclusive end date.
        public DateTime PeriodEndExclusive { get; set; }

        public int TotalBookings { get; set; }

        public int PendingAppointments { get; set; }

        public int ConfirmedAppointments { get; set; }

        public int CompletedAppointments { get; set; }

        public int CancelledAppointments { get; set; }

        public int UniqueCustomers { get; set; }

        public int NewCustomers { get; set; }

        public int ReturningCustomers { get; set; }

        public int WebsiteBookings { get; set; }

        public int WhatsAppBookings { get; set; }

        public List<BookingTrendDto> BookingTrends { get; set; } = new();

        public List<ServiceAnalyticsDto> PopularServices { get; set; } = new();
    }
}
