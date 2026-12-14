
using Bookings.Data;
using Bookings.Entities.Dtos;
using Bookings.Entities.Models;
using Microsoft.EntityFrameworkCore;

namespace Bookings.Services.AI
{
    public class BookingTools
    {
        private readonly BookingDbContext _context;
        private readonly AppointmentService _appointmentService;

        public BookingTools(
            BookingDbContext context,
            AppointmentService appointmentService)
        {
            _context = context;
            _appointmentService = appointmentService;
        }

        public async Task<List<BusinessServiceToolDto>> GetBusinessServicesAsync(
            Guid businessId,
            CancellationToken cancellationToken = default)
        {
            var businessExists = await _context.Businesses
                .AnyAsync(
                    b => b.BusinessId == businessId && b.IsActive,
                    cancellationToken);

            if (!businessExists)
            {
                throw new InvalidOperationException(
                    "Business not found or inactive.");
            }

            return await _context.Services
                .AsNoTracking()
                .Where(s =>
                    s.BusinessId == businessId &&
                    s.IsActive)
                .OrderBy(s => s.Name)
                .Select(s => new BusinessServiceToolDto
                {
                    ServiceId = s.Id,
                    Name = s.Name,
                    Description = s.Description,
                    Price = s.Price,
                    DurationMinutes = s.DurationMinutes
                })
                .ToListAsync(cancellationToken);
        }

        // Resolve a service name to its actual database ID.
        public async Task<int> ResolveServiceIdAsync(
            Guid businessId,
            string serviceName,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(serviceName))
            {
                throw new InvalidOperationException(
                    "A service name is required.");
            }

            var services = await _context.Services
                .AsNoTracking()
                .Where(s =>
                    s.BusinessId == businessId &&
                    s.IsActive)
                .Select(s => new
                {
                    s.Id,
                    s.Name
                })
                .ToListAsync(cancellationToken);

            var matchingServices = services
                .Where(s => string.Equals(
                    s.Name.Trim(),
                    serviceName.Trim(),
                    StringComparison.OrdinalIgnoreCase))
                .ToList();

            if (matchingServices.Count == 0)
            {
                throw new InvalidOperationException(
                    $"The service '{serviceName}' could not be found. " +
                    "Please ask the customer to choose from the available services.");
            }

            if (matchingServices.Count > 1)
            {
                throw new InvalidOperationException(
                    $"More than one service matches '{serviceName}'. " +
                    "Please ask the customer to clarify which service they want.");
            }

            return matchingServices[0].Id;
        }

        public async Task<List<BusinessOperatingHoursToolDto>> GetBusinessHoursAsync(
            Guid businessId,
            CancellationToken cancellationToken = default)
        {
            var businessExists = await _context.Businesses
                .AnyAsync(
                    b => b.BusinessId == businessId && b.IsActive,
                    cancellationToken);

            if (!businessExists)
            {
                throw new InvalidOperationException(
                    "Business not found or inactive.");
            }

            var operatingHours = await _context.OperatingHours
                .AsNoTracking()
                .Where(h => h.BusinessId == businessId)
                .ToListAsync(cancellationToken);

            var hoursLookup = operatingHours.ToDictionary(h => h.DayOfWeek);

            return Enum.GetValues<DayOfWeek>()
                .Select(day =>
                {
                    if (!hoursLookup.TryGetValue(day, out var hours))
                    {
                        return new BusinessOperatingHoursToolDto
                        {
                            Day = day.ToString(),
                            IsConfigured = false,
                            IsClosed = false,
                            OpeningTime = null,
                            ClosingTime = null
                        };
                    }

                    return new BusinessOperatingHoursToolDto
                    {
                        Day = day.ToString(),
                        IsConfigured = true,
                        IsClosed = hours.IsClosed,
                        OpeningTime = hours.OpeningTime?.ToString("HH:mm"),
                        ClosingTime = hours.ClosingTime?.ToString("HH:mm")
                    };
                })
                .ToList();
        }

        // Existing ID-based availability method.
        public async Task<List<AvailableAppointmentSlotDto>> CheckAvailabilityAsync(
            Guid businessId,
            int serviceId,
            DateOnly date,
            TimeOnly? preferredStartTime = null,
            TimeOnly? preferredEndTime = null,
            CancellationToken cancellationToken = default)
        {
            return await _appointmentService.GetAvailableSlotsAsync(
                businessId,
                serviceId,
                date,
                preferredStartTime,
                preferredEndTime,
                cancellationToken);
        }

        // New name-based availability method.
        public async Task<List<AvailableAppointmentSlotDto>> CheckAvailabilityByNameAsync(
            Guid businessId,
            string serviceName,
            DateOnly date,
            TimeOnly? preferredStartTime = null,
            TimeOnly? preferredEndTime = null,
            CancellationToken cancellationToken = default)
        {
            var serviceId = await ResolveServiceIdAsync(
                businessId,
                serviceName,
                cancellationToken);

            return await CheckAvailabilityAsync(
                businessId,
                serviceId,
                date,
                preferredStartTime,
                preferredEndTime,
                cancellationToken);
        }

        // Existing ID-based appointment creation method.
        public async Task<AppointmentResponseDto> CreateAppointmentAsync(
            Guid businessId,
            Guid conversationId,
            int serviceId,
            DateOnly date,
            TimeOnly startTime,
            string customerName,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(customerName))
            {
                throw new InvalidOperationException(
                    "Customer name is required.");
            }

            var conversation = await _context.Conversations
                .FirstOrDefaultAsync(c =>
                    c.Id == conversationId &&
                    c.BusinessId == businessId &&
                    c.IsActive,
                    cancellationToken);

            if (conversation == null)
            {
                throw new InvalidOperationException(
                    "The booking conversation could not be found or is inactive.");
            }

            var customerPhone = conversation.CustomerPhone;

            if (string.IsNullOrWhiteSpace(customerPhone))
            {
                throw new InvalidOperationException(
                    "Customer phone number is missing.");
            }

            var availableSlots =
                await _appointmentService.GetAvailableSlotsAsync(
                    businessId,
                    serviceId,
                    date,
                    cancellationToken: cancellationToken);

            var requestedStartTime = startTime.ToString("HH:mm");

            var selectedSlot = availableSlots.FirstOrDefault(slot =>
                slot.StartTimeLocal == requestedStartTime);

            if (selectedSlot == null)
            {
                throw new InvalidOperationException(
                    "Unfortunately, that appointment slot is no longer available. " +
                    "Please select another available time.");
            }

            var bookingSource =
                conversation.Channel == ConversationChannel.WhatsApp
                    ? BookingSource.WhatsApp
                    : BookingSource.Website;

            var appointmentDto = new AppointmentDto
            {
                BusinessId = businessId,
                ServiceId = serviceId,
                StartTime = selectedSlot.StartTimeUtc,
                EndTime = selectedSlot.EndTimeUtc,
                CustomerName = customerName.Trim(),
                CustomerPhone = customerPhone,
                BookingSource = bookingSource
            };

            var createdAppointment =
                await _appointmentService.CreateAppointment(appointmentDto);

            conversation.CustomerName = customerName.Trim();

            await _context.SaveChangesAsync(cancellationToken);

            return createdAppointment;
        }

        // New name-based appointment creation method.
        public async Task<AppointmentResponseDto> CreateAppointmentByNameAsync(
            Guid businessId,
            Guid conversationId,
            string serviceName,
            DateOnly date,
            TimeOnly startTime,
            string customerName,
            CancellationToken cancellationToken = default)
        {
            var serviceId = await ResolveServiceIdAsync(
                businessId,
                serviceName,
                cancellationToken);

            return await CreateAppointmentAsync(
                businessId,
                conversationId,
                serviceId,
                date,
                startTime,
                customerName,
                cancellationToken);
        }

        public async Task<string> GetBusinessTimeZoneIdAsync(
            Guid businessId,
            CancellationToken cancellationToken = default)
        {
            var timeZoneId = await _context.Businesses
                .Where(b => b.BusinessId == businessId && b.IsActive)
                .Select(b => b.TimeZoneId)
                .FirstOrDefaultAsync(cancellationToken);

            if (string.IsNullOrWhiteSpace(timeZoneId))
            {
                return "Africa/Johannesburg";
            }

            return timeZoneId;
        }
    }

    public class BusinessServiceToolDto
    {
        public int ServiceId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal Price { get; set; }
        public int DurationMinutes { get; set; }
    }

    public class BusinessOperatingHoursToolDto
    {
        public string Day { get; set; } = string.Empty;
        public bool IsConfigured { get; set; }
        public bool IsClosed { get; set; }
        public string? OpeningTime { get; set; }
        public string? ClosingTime { get; set; }
    }
}
