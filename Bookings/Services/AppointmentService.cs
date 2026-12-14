using Bookings.Data;
using Bookings.Entities.Dtos;
using Bookings.Entities.Models;
using Bookings.Interfaces;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using System.Data;

namespace Bookings.Services
{
    public class AppointmentService
    {
        private readonly BookingDbContext _context;
        private readonly IPhoneNumberNormalizer _phoneNormalizer;
        public AppointmentService(BookingDbContext context, IPhoneNumberNormalizer phoneNormalizer)
        {
            _context = context;
            _phoneNormalizer = phoneNormalizer;
        }

        public async Task<List<AppointmentResponseDto>> GetAppointments(Guid businessId)
        {
            bool businessExists = await _context.Businesses
                .AnyAsync(b => b.BusinessId == businessId);

            if (!businessExists)
                throw new InvalidOperationException("Business not found.");

            var appointments = await _context.Appointments
                .AsNoTracking()
                .Where(a => a.BusinessId == businessId)
                .OrderBy(a => a.StartTime)
                .Select(a => new AppointmentResponseDto
                {
                    Id = a.Id,
                    BusinessId = a.BusinessId,
                    ServiceId = a.ServiceId,
                    StartTime = a.StartTime,
                    EndTime = a.EndTime,
                    CustomerName = a.CustomerName,
                    CustomerPhone = a.CustomerPhone,
                    Status = a.Status
                })
                .ToListAsync();

            return appointments;
        }

        // CREATE APPOINTMENT
        public async Task<AppointmentResponseDto> CreateAppointment(AppointmentDto appointment)
        {
            await ValidateBusinessHours(
                appointment.BusinessId,
                appointment.StartTime,
                appointment.EndTime);

            if (string.IsNullOrWhiteSpace(appointment.CustomerName) ||
                string.IsNullOrWhiteSpace(appointment.CustomerPhone))
            {
                throw new InvalidOperationException(
                    "Customer name and phone number are required.");
            }

            bool hasConflict = await _context.Appointments.AnyAsync(a =>
                a.BusinessId == appointment.BusinessId &&
                a.Status != AppointmentStatus.Cancelled &&
                appointment.StartTime < a.EndTime &&
                appointment.EndTime > a.StartTime);

            if (hasConflict)
                throw new InvalidOperationException(
                    "This appointment time is already booked.");

            var service = await GetValidService(appointment.BusinessId, appointment.ServiceId);

            var newAppointment = new Appointment
            {
                BusinessId = appointment.BusinessId,
                StartTime = appointment.StartTime,
                EndTime = appointment.EndTime,
                CustomerName = appointment.CustomerName,
                CustomerPhone = appointment.CustomerPhone,
                ServiceId = service.Id,

                Status = appointment.BookingSource == BookingSource.Website || appointment.BookingSource == BookingSource.WhatsApp? AppointmentStatus.Confirmed : AppointmentStatus.Pending,

                NormalizedCustomerPhone = _phoneNormalizer.Normalize(appointment.CustomerPhone),

                BookingSource = appointment.BookingSource,

                Service = service,
            };

            _context.Appointments.Add(newAppointment);

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateException ex) when (IsAppointmentOverlap(ex))
            {
                throw new InvalidOperationException(
                    "This appointment time has just been booked. Please select another time.");
            }

            return MapAppointmentToResponseDto(newAppointment);
        }

        public async Task<AppointmentResponseDto> ConfirmAppointment(Guid businessId, int appointmentId)
        {
            var appointment = await _context.Appointments
                .FirstOrDefaultAsync(a =>
                    a.Id == appointmentId &&
                    a.BusinessId == businessId);

            if (appointment == null)
                throw new InvalidOperationException("Appointment not found.");

            if (appointment.Status == AppointmentStatus.Confirmed)
                throw new InvalidOperationException(
                    "Appointment is already confirmed.");

            if (appointment.Status != AppointmentStatus.Pending)
                throw new InvalidOperationException(
                    "Only pending appointments can be confirmed.");

            appointment.Status = AppointmentStatus.Confirmed;

            await _context.SaveChangesAsync();

            return MapAppointmentToResponseDto(appointment);
        }


        // UPDATE APPOINTMENT

        public async Task<AppointmentResponseDto> UpdateAppointment(UpdateAppointmentDto appointment)
        {
            var existingAppointment = await _context.Appointments
                .FirstOrDefaultAsync(a =>
                    a.Id == appointment.Id &&
                    a.BusinessId == appointment.BusinessId);

            if (existingAppointment == null)
                throw new InvalidOperationException("Appointment not found.");

            if (existingAppointment.Status == AppointmentStatus.Cancelled ||
                existingAppointment.Status == AppointmentStatus.Completed)
            {
                throw new InvalidOperationException(
                    "Cancelled or completed appointments cannot be updated.");
            }

            await ValidateBusinessHours(
                appointment.BusinessId,
                appointment.StartTime,
                appointment.EndTime);

            if (string.IsNullOrWhiteSpace(appointment.CustomerName) ||
                string.IsNullOrWhiteSpace(appointment.CustomerPhone))
            {
                throw new InvalidOperationException(
                    "Customer name and phone number are required.");
            }

            

            bool hasConflict = await _context.Appointments.AnyAsync(a =>
                a.BusinessId == appointment.BusinessId &&
                a.Id != appointment.Id &&
                a.Status != AppointmentStatus.Cancelled &&
                appointment.StartTime < a.EndTime &&
                appointment.EndTime > a.StartTime);

            if (hasConflict)
                throw new InvalidOperationException(
                    "This appointment time is already booked.");

            var service = await GetValidService(appointment.BusinessId, appointment.ServiceId);

            existingAppointment.StartTime = appointment.StartTime;
            existingAppointment.EndTime = appointment.EndTime;
            existingAppointment.CustomerName = appointment.CustomerName;
            existingAppointment.CustomerPhone = appointment.CustomerPhone;
            existingAppointment.NormalizedCustomerPhone =_phoneNormalizer.Normalize(appointment.CustomerPhone);
            existingAppointment.ServiceId = service.Id;
            existingAppointment.Service = service;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateException ex) when (IsAppointmentOverlap(ex))
            {
                throw new InvalidOperationException(
                    "This appointment time has just been booked. Please select another time.");
            }

            return MapAppointmentToResponseDto(existingAppointment);
        }


        // CANCEL APPOINTMENT
        public async Task<AppointmentResponseDto> CancelAppointment(Guid businessId, int appointmentId)
        {
            var appointment = await _context.Appointments
                .FirstOrDefaultAsync(a =>
                    a.Id == appointmentId &&
                    a.BusinessId == businessId);

            if (appointment == null)
                throw new InvalidOperationException("Appointment not found.");

            if (appointment.Status == AppointmentStatus.Cancelled)
                throw new InvalidOperationException(
                    "Appointment is already cancelled.");

            if (appointment.Status == AppointmentStatus.Completed)
                throw new InvalidOperationException(
                    "Completed appointments cannot be cancelled.");

            appointment.Status = AppointmentStatus.Cancelled;

            await _context.SaveChangesAsync();

            return MapAppointmentToResponseDto(appointment);
        }


        // MAP APPOINTMENT ENTITY TO RESPONSE DTO
        private static AppointmentResponseDto MapAppointmentToResponseDto(Appointment appointment)
        {
            return new AppointmentResponseDto
            {
                Id = appointment.Id,
                BusinessId = appointment.BusinessId,
                StartTime = appointment.StartTime,
                EndTime = appointment.EndTime,
                CustomerName = appointment.CustomerName,
                CustomerPhone = appointment.CustomerPhone,
                Status = appointment.Status,
                ServiceId = appointment.ServiceId,
            };
        }



        private async Task ValidateBusinessHours(Guid businessId, DateTime startTime, DateTime endTime)
        {
            if (startTime.Kind != DateTimeKind.Utc || endTime.Kind != DateTimeKind.Utc)
            {
                throw new InvalidOperationException(
                    "Appointment times must be supplied in UTC.");
            }

            var business = await _context.Businesses
                .Include(b => b.OperatingHours)
                .FirstOrDefaultAsync(b => b.BusinessId == businessId);

            if (business == null)
                throw new InvalidOperationException("Business not found.");

            if (!business.IsActive)
                throw new InvalidOperationException("Business is inactive.");

            if (startTime >= endTime)
                throw new InvalidOperationException(
                    "Appointment end time must be after start time.");

            TimeZoneInfo timeZone;

            try
            {
                timeZone = TimeZoneInfo.FindSystemTimeZoneById(
                    business.TimeZoneId);
            }
            catch (TimeZoneNotFoundException)
            {
                throw new InvalidOperationException(
                    "Business has an invalid time zone.");
            }
            catch (InvalidTimeZoneException)
            {
                throw new InvalidOperationException(
                    "Business has an invalid time zone.");
            }

            // Convert UTC appointment times to business local time
            DateTime localStart = TimeZoneInfo.ConvertTimeFromUtc(startTime, timeZone);

            DateTime localEnd = TimeZoneInfo.ConvertTimeFromUtc(endTime, timeZone);

            // Appointments cannot cross business calendar days
            if (DateOnly.FromDateTime(localStart) !=
                DateOnly.FromDateTime(localEnd))
            {
                throw new InvalidOperationException(
                    "Appointments cannot cross operating days.");
            }

            var dayOfWeek = localStart.DayOfWeek;

            var hours = business.OperatingHours
                .FirstOrDefault(h => h.DayOfWeek == dayOfWeek);

            if (hours == null || hours.IsClosed)
                throw new InvalidOperationException(
                    "Business is closed on this day.");

            if (hours.OpeningTime == null || hours.ClosingTime == null)
                throw new InvalidOperationException(
                    "Business operating hours are not configured.");

            TimeOnly appointmentStart = TimeOnly.FromDateTime(localStart);
            TimeOnly appointmentEnd = TimeOnly.FromDateTime(localEnd);

            if (appointmentStart < hours.OpeningTime.Value ||
                appointmentEnd > hours.ClosingTime.Value)
            {
                throw new InvalidOperationException(
                    $"Appointment must be within business operating hours: " +
                    $"{hours.OpeningTime.Value} - {hours.ClosingTime.Value}.");
            }
        }

        private static bool IsAppointmentOverlap(DbUpdateException exception)
        {
            return exception.InnerException is PostgresException postgresException && postgresException.SqlState == PostgresErrorCodes.ExclusionViolation;
        }


        // COMPLETE APPOINTMENT AND CHECK LOYALTY REWARDS
        public async Task<AppointmentResponseDto> CompleteAppointment(
            Guid businessId,
            int appointmentId,
            Guid ownerId)
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            // Retrieve appointment and verify business ownership
            var appointment = await _context.Appointments
                .Include(a => a.Business)
                .FirstOrDefaultAsync(a =>
                    a.Id == appointmentId &&
                    a.BusinessId == businessId &&
                    a.Business.OwnerId == ownerId);

            if (appointment == null)
                throw new InvalidOperationException("Appointment not found.");

            // Prevent duplicate reward processing
            if (appointment.Status == AppointmentStatus.Completed)
            {
                await transaction.CommitAsync();
                return MapAppointmentToResponseDto(appointment);
            }

            if (appointment.Status != AppointmentStatus.Confirmed)
            {
                throw new InvalidOperationException(
                    "Only confirmed appointments can be completed.");
            }

            if (string.IsNullOrWhiteSpace(appointment.NormalizedCustomerPhone))
            {
                throw new InvalidOperationException(
                    "The customer's normalised phone number is missing.");
            }

            // Mark appointment as completed
            appointment.Status = AppointmentStatus.Completed;

            await _context.SaveChangesAsync();

            // Find active loyalty programme
            var loyaltyProgram = await _context.LoyaltyPrograms
                .FirstOrDefaultAsync(p =>
                    p.BusinessId == businessId &&
                    p.IsActive);

            if (loyaltyProgram == null)
            {
                await transaction.CommitAsync();
                return MapAppointmentToResponseDto(appointment);
            }

            // Count completed visits for this customer.
            // Appointments used to redeem rewards are excluded.
            int completedVisits = await _context.Appointments
                .CountAsync(a =>
                    a.BusinessId == businessId &&
                    a.NormalizedCustomerPhone ==
                        appointment.NormalizedCustomerPhone &&
                    a.Status == AppointmentStatus.Completed &&
                    !_context.CustomerRewards.Any(r =>
                        r.RedeemedAppointmentId == a.Id));

            // Check whether the customer has reached a reward milestone
            if (completedVisits > 0 &&
                completedVisits % loyaltyProgram.RequiredVisits == 0)
            {
                // Create a reward using the current programme settings.
                // These values are saved so future programme changes
                // won't change rewards already earned.
                var reward = new CustomerReward
                {
                    BusinessId = businessId,
                    LoyaltyProgramId = loyaltyProgram.Id,
                    CustomerPhone = appointment.NormalizedCustomerPhone,
                    VisitMilestone = completedVisits,

                    RewardDescription = loyaltyProgram.RewardDescription,
                    RewardType = loyaltyProgram.RewardType,
                    RewardValue = loyaltyProgram.RewardValue,

                    EarnedAt = DateTime.UtcNow,

                    ExpiresAt = loyaltyProgram.ExpiryDays.HasValue
                        ? DateTime.UtcNow.AddDays(loyaltyProgram.ExpiryDays.Value)
                        : null,

                    Status = RewardStatus.Available
                };

                _context.CustomerRewards.Add(reward);

                await _context.SaveChangesAsync();
            }

            await transaction.CommitAsync();

            return MapAppointmentToResponseDto(appointment);
        }



        public async Task<List<AvailableAppointmentSlotDto>> GetAvailableSlotsAsync(
            Guid businessId,
            int serviceId,
            DateOnly date,
            TimeOnly? preferredStartTime = null,
            TimeOnly? preferredEndTime = null,
            CancellationToken cancellationToken = default)
        {
            var business = await _context.Businesses
                .Include(b => b.OperatingHours)
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    b => b.BusinessId == businessId,
                    cancellationToken);

            if (business == null || !business.IsActive)
                throw new InvalidOperationException(
                    "Business not found or inactive.");

            var service = await _context.Services
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    s => s.Id == serviceId &&
                         s.BusinessId == businessId &&
                         s.IsActive,
                    cancellationToken);

            if (service == null)
                throw new InvalidOperationException(
                    "The selected service does not exist or is inactive.");

            if (service.DurationMinutes <= 0)
                throw new InvalidOperationException(
                    "The selected service has an invalid duration.");

            if (preferredStartTime.HasValue != preferredEndTime.HasValue)
                throw new ArgumentException(
                    "Both preferred start and end times must be supplied.");

            if (preferredStartTime.HasValue &&
                preferredStartTime.Value >= preferredEndTime!.Value)
                throw new ArgumentException(
                    "The preferred end time must be after the start time.");

            TimeZoneInfo timeZone;

            try
            {
                timeZone = TimeZoneInfo.FindSystemTimeZoneById(
                    business.TimeZoneId);
            }
            catch (TimeZoneNotFoundException)
            {
                throw new InvalidOperationException(
                    "Business has an invalid time zone.");
            }
            catch (InvalidTimeZoneException)
            {
                throw new InvalidOperationException(
                    "Business has an invalid time zone.");
            }

            var operatingHours = business.OperatingHours
                .FirstOrDefault(h => h.DayOfWeek == date.DayOfWeek);

            if (operatingHours == null)
                throw new InvalidOperationException(
                    "Business operating hours are not configured for this day.");

            if (operatingHours.IsClosed)
                return new List<AvailableAppointmentSlotDto>();

            if (!operatingHours.OpeningTime.HasValue ||
                !operatingHours.ClosingTime.HasValue)
                throw new InvalidOperationException(
                    "Business operating hours are not configured.");

            var openingTime = operatingHours.OpeningTime.Value;
            var closingTime = operatingHours.ClosingTime.Value;

            if (openingTime >= closingTime)
                throw new InvalidOperationException(
                    "Business operating hours are invalid.");

            // Convert the local business day into UTC boundaries.
            var localDayStart = date.ToDateTime(
                TimeOnly.MinValue,
                DateTimeKind.Unspecified);

            var localDayEnd = date.AddDays(1).ToDateTime(
                TimeOnly.MinValue,
                DateTimeKind.Unspecified);

            var utcDayStart = TimeZoneInfo.ConvertTimeToUtc(
                localDayStart, timeZone);

            var utcDayEnd = TimeZoneInfo.ConvertTimeToUtc(
                localDayEnd, timeZone);

            // Retrieve appointments that could overlap this business day.
            // Cancelled appointments do not block availability.
            var existingAppointments = await _context.Appointments
                .AsNoTracking()
                .Where(a =>
                    a.BusinessId == businessId &&
                    a.Status != AppointmentStatus.Cancelled &&
                    a.StartTime < utcDayEnd &&
                    a.EndTime > utcDayStart)
                .Select(a => new
                {
                    a.StartTime,
                    a.EndTime
                })
                .ToListAsync(cancellationToken);

            var availableSlots = new List<AvailableAppointmentSlotDto>();

            var localOpening = date.ToDateTime(
                openingTime,
                DateTimeKind.Unspecified);

            var localClosing = date.ToDateTime(
                closingTime,
                DateTimeKind.Unspecified);

            var duration = TimeSpan.FromMinutes(service.DurationMinutes);
            var interval = TimeSpan.FromMinutes(30);

            var nowUtc = DateTime.UtcNow;

            for (var candidate = localOpening;
                 candidate.Add(duration) <= localClosing;
                 candidate = candidate.Add(interval))
            {
                var candidateEnd = candidate.Add(duration);

                var candidateStartTime = TimeOnly.FromDateTime(candidate);
                var candidateEndTime = TimeOnly.FromDateTime(candidateEnd);

                // Respect an optional customer-preferred time range.
                if (preferredStartTime.HasValue &&
                    (candidateStartTime < preferredStartTime.Value ||
                     candidateEndTime > preferredEndTime!.Value))
                {
                    continue;
                }

                // Skip invalid or ambiguous local times around DST changes.
                if (timeZone.IsInvalidTime(candidate) ||
                    timeZone.IsAmbiguousTime(candidate) ||
                    timeZone.IsInvalidTime(candidateEnd) ||
                    timeZone.IsAmbiguousTime(candidateEnd))
                {
                    continue;
                }

                var startUtc = TimeZoneInfo.ConvertTimeToUtc(
                    candidate, timeZone);

                var endUtc = TimeZoneInfo.ConvertTimeToUtc(
                    candidateEnd, timeZone);

                // Do not offer appointment slots in the past.
                if (startUtc <= nowUtc)
                    continue;

                // Check for overlapping appointments.
                var hasConflict = existingAppointments.Any(a =>
                    startUtc < a.EndTime &&
                    endUtc > a.StartTime);

                if (hasConflict)
                    continue;

                availableSlots.Add(new AvailableAppointmentSlotDto
                {
                    StartTimeUtc = startUtc,
                    EndTimeUtc = endUtc,
                    StartTimeLocal = candidateStartTime.ToString("HH:mm"),
                    EndTimeLocal = candidateEndTime.ToString("HH:mm")
                });
            }

            return availableSlots;
        }




        private async Task<Service> GetValidService(Guid businessId, int serviceId)
        {
            var service = await _context.Services
                .FirstOrDefaultAsync(s =>
                    s.Id == serviceId &&
                    s.BusinessId == businessId &&
                    s.IsActive);

            if (service == null)
            {
                throw new InvalidOperationException(
                    "The selected service does not exist or is inactive.");
            }

            return service;
        }



    }
}
