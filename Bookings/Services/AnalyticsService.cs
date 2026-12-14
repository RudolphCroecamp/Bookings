
using Bookings.Data;
using Bookings.Entities.Dtos;
using Bookings.Entities.Models;
using Microsoft.EntityFrameworkCore;

namespace Bookings.Services
{
    public class AnalyticsService
    {
        private readonly BookingDbContext _context;

        public AnalyticsService(BookingDbContext context)
        {
            _context = context;
        }

        public async Task<AnalyticsOverviewDto?> GetOverviewAsync(
            Guid businessId,
            int year,
            int? month)
        {
            // Get the business timezone.
            var business = await _context.Businesses
                .AsNoTracking()
                .Where(b => b.BusinessId == businessId)
                .Select(b => new
                {
                    b.BusinessId,
                    b.TimeZoneId
                })
                .FirstOrDefaultAsync();

            if (business == null)
                return null;

            // Resolve the business timezone.
            TimeZoneInfo timeZone;

            try
            {
                timeZone = TimeZoneInfo.FindSystemTimeZoneById(
                    string.IsNullOrWhiteSpace(business.TimeZoneId)
                        ? "UTC"
                        : business.TimeZoneId);
            }
            catch (TimeZoneNotFoundException)
            {
                timeZone = TimeZoneInfo.Utc;
            }
            catch (InvalidTimeZoneException)
            {
                timeZone = TimeZoneInfo.Utc;
            }

            // Determine the reporting period in local business time.
            DateTime localStart;
            DateTime localEnd;

            if (month.HasValue)
            {
                localStart = new DateTime(year, month.Value, 1);
                localEnd = localStart.AddMonths(1);
            }
            else
            {
                localStart = new DateTime(year, 1, 1);
                localEnd = localStart.AddYears(1);
            }

            // Convert local boundaries to UTC for database queries.
            DateTime startUtc = ConvertToUtc(localStart, timeZone);
            DateTime endUtc = ConvertToUtc(localEnd, timeZone);

            // Load appointments within the reporting period.
            var appointments = await _context.Appointments
                .AsNoTracking()
                .Where(a =>
                    a.BusinessId == businessId &&
                    a.StartTime >= startUtc &&
                    a.StartTime < endUtc)
                .Select(a => new AppointmentAnalyticsRecord
                {
                    Id = a.Id,
                    StartTime = a.StartTime,
                    Status = a.Status,
                    BookingSource = a.BookingSource,
                    ServiceId = a.ServiceId,

                    ServiceName = a.Service != null
                        ? a.Service.Name
                        : "Unknown service",

                    CustomerKey =
                        a.NormalizedCustomerPhone != null &&
                        a.NormalizedCustomerPhone != ""
                            ? a.NormalizedCustomerPhone
                            : a.CustomerPhone
                })
                .ToListAsync();

            // Basic appointment statistics.
            int totalBookings = appointments.Count;

            int pending = appointments.Count(a =>
                a.Status == AppointmentStatus.Pending);

            int confirmed = appointments.Count(a =>
                a.Status == AppointmentStatus.Confirmed);

            int completed = appointments.Count(a =>
                a.Status == AppointmentStatus.Completed);

            int cancelled = appointments.Count(a =>
                a.Status == AppointmentStatus.Cancelled);

            int websiteBookings = appointments.Count(a =>
                a.BookingSource == BookingSource.Website);

            int whatsAppBookings = appointments.Count(a =>
                a.BookingSource == BookingSource.WhatsApp);

            // Get customers who completed appointments during this period.
            var currentCustomerKeys = appointments
                .Where(a =>
                    a.Status == AppointmentStatus.Completed &&
                    !string.IsNullOrWhiteSpace(a.CustomerKey))
                .Select(a => a.CustomerKey)
                .Distinct()
                .ToList();

            // Find customers who completed appointments before this period.
            var returningCustomerKeys = new List<string>();

            if (currentCustomerKeys.Count > 0)
            {
                returningCustomerKeys = await _context.Appointments
                    .AsNoTracking()
                    .Where(a =>
                        a.BusinessId == businessId &&
                        a.Status == AppointmentStatus.Completed &&
                        a.StartTime < startUtc &&
                        currentCustomerKeys.Contains(
                            a.NormalizedCustomerPhone != null &&
                            a.NormalizedCustomerPhone != ""
                                ? a.NormalizedCustomerPhone
                                : a.CustomerPhone))
                    .Select(a =>
                        a.NormalizedCustomerPhone != null &&
                        a.NormalizedCustomerPhone != ""
                            ? a.NormalizedCustomerPhone
                            : a.CustomerPhone)
                    .Distinct()
                    .ToListAsync();
            }

            int uniqueCustomers = currentCustomerKeys.Count;

            int returningCustomers = returningCustomerKeys.Count;

            int newCustomers = uniqueCustomers - returningCustomers;

            // Popular services.
            var popularServices = appointments
                .GroupBy(a => new
                {
                    a.ServiceId,
                    a.ServiceName
                })
                .Select(group => new ServiceAnalyticsDto
                {
                    ServiceId = group.Key.ServiceId,
                    ServiceName = group.Key.ServiceName,
                    TotalBookings = group.Count(),
                    CompletedAppointments = group.Count(a =>
                        a.Status == AppointmentStatus.Completed)
                })
                .OrderByDescending(s => s.TotalBookings)
                .Take(5)
                .ToList();

            // Generate booking trends.
            var bookingTrends = GenerateBookingTrends(
                appointments,
                localStart,
                month.HasValue,
                timeZone);

            return new AnalyticsOverviewDto
            {
                BusinessId = businessId,
                Year = year,
                Month = month,

                PeriodStart = localStart,
                PeriodEndExclusive = localEnd,

                TotalBookings = totalBookings,

                PendingAppointments = pending,
                ConfirmedAppointments = confirmed,
                CompletedAppointments = completed,
                CancelledAppointments = cancelled,

                UniqueCustomers = uniqueCustomers,
                NewCustomers = newCustomers,
                ReturningCustomers = returningCustomers,

                WebsiteBookings = websiteBookings,
                WhatsAppBookings = whatsAppBookings,

                BookingTrends = bookingTrends,
                PopularServices = popularServices
            };
        }

        private static DateTime ConvertToUtc(
            DateTime localDateTime,
            TimeZoneInfo timeZone)
        {
            localDateTime = DateTime.SpecifyKind(
                localDateTime,
                DateTimeKind.Unspecified);

            return TimeZoneInfo.ConvertTimeToUtc(
                localDateTime,
                timeZone);
        }

        private static List<BookingTrendDto> GenerateBookingTrends(
            IEnumerable<AppointmentAnalyticsRecord> appointments,
            DateTime localStart,
            bool isMonthlyReport,
            TimeZoneInfo timeZone)
        {
            int bucketCount = isMonthlyReport
                ? DateTime.DaysInMonth(localStart.Year, localStart.Month)
                : 12;

            var trends = new List<BookingTrendDto>();

            for (int i = 0; i < bucketCount; i++)
            {
                DateTime bucketStart = isMonthlyReport
                    ? localStart.AddDays(i)
                    : localStart.AddMonths(i);

                DateTime nextBucket = isMonthlyReport
                    ? bucketStart.AddDays(1)
                    : bucketStart.AddMonths(1);

                var bucketAppointments = appointments
                    .Where(a =>
                    {
                        DateTime utcAppointmentTime =
                            DateTime.SpecifyKind(
                                a.StartTime,
                                DateTimeKind.Utc);

                        DateTime localAppointmentTime =
                            TimeZoneInfo.ConvertTimeFromUtc(
                                utcAppointmentTime,
                                timeZone);

                        return localAppointmentTime >= bucketStart &&
                               localAppointmentTime < nextBucket;
                    })
                    .ToList();

                trends.Add(new BookingTrendDto
                {
                    Label = isMonthlyReport
                        ? bucketStart.ToString("dd MMM")
                        : bucketStart.ToString("MMM"),

                    PeriodStart = bucketStart,

                    TotalBookings = bucketAppointments.Count,

                    CompletedAppointments = bucketAppointments.Count(a =>
                        a.Status == AppointmentStatus.Completed),

                    CancelledAppointments = bucketAppointments.Count(a =>
                        a.Status == AppointmentStatus.Cancelled)
                });
            }

            return trends;
        }

        // Strongly typed appointment projection for analytics.
        private class AppointmentAnalyticsRecord
        {
            public int Id { get; set; }

            public DateTime StartTime { get; set; }

            public AppointmentStatus Status { get; set; }

            public BookingSource BookingSource { get; set; }

            public int? ServiceId { get; set; }

            public string ServiceName { get; set; } = string.Empty;

            public string CustomerKey { get; set; } = string.Empty;
        }
    }
}
