
using Bookings.Data;
using Bookings.Entities.Dtos;
using Bookings.Entities.Dtos.Loyalty;
using Bookings.Entities.Models;
using Bookings.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Bookings.Services
{
    public class LoyaltyService
    {
        private readonly BookingDbContext _context;
        private readonly IPhoneNumberNormalizer _phoneNumberNormalizer;

        public LoyaltyService(BookingDbContext context, IPhoneNumberNormalizer phoneNumberNormalizer)
        {
            _context = context;
            _phoneNumberNormalizer = phoneNumberNormalizer;
        }

        public async Task<LoyaltyProgramDto?> GetProgramAsync(Guid businessId)
        {
            var program = await _context.LoyaltyPrograms
                .AsNoTracking()
                .Include(p => p.QualifyingServices)
                .FirstOrDefaultAsync(p => p.BusinessId == businessId);

            if (program == null)
                return null;

            return MapToDto(program);
        }

        public async Task<LoyaltyProgramDto> UpdateProgramAsync(
            Guid businessId,
            UpdateLoyaltyProgramDto dto)
        {
            // Check that the business exists.
            var businessExists = await _context.Businesses
                .AnyAsync(b => b.BusinessId == businessId);

            if (!businessExists)
                throw new InvalidOperationException("Business not found.");

            // Validate the qualification type.
            if (!Enum.IsDefined(dto.QualificationType))
                throw new ArgumentException("Invalid loyalty qualification type.");

            // Validate reward configuration.
            switch (dto.RewardType)
            {
                case RewardType.FreeService:

                    if (dto.RewardServiceId == null)
                    {
                        throw new ArgumentException(
                            "Please select a service for the free-service reward.");
                    }

                    dto.RewardValue = null;
                    break;

                case RewardType.PercentageDiscount:

                    if (dto.RewardValue == null ||
                        dto.RewardValue <= 0 ||
                        dto.RewardValue > 100)
                    {
                        throw new ArgumentException(
                            "Percentage discounts must be between 0 and 100.");
                    }

                    break;

                case RewardType.FixedDiscount:

                    if (dto.RewardValue == null ||
                        dto.RewardValue <= 0)
                    {
                        throw new ArgumentException(
                            "A fixed discount must have a value greater than zero.");
                    }

                    dto.RewardServiceId = null;
                    break;

                case RewardType.Custom:

                    dto.RewardValue = null;
                    dto.RewardServiceId = null;
                    break;

                default:
                    throw new ArgumentException("Invalid reward type.");
            }

            // Validate selected qualifying services.
            var qualifyingServiceIds = new List<int>();

            if (dto.QualificationType == LoyaltyQualificationType.SelectedServices)
            {
                qualifyingServiceIds = (dto.QualifyingServiceIds ?? new List<int>())
                    .Distinct()
                    .ToList();

                if (qualifyingServiceIds.Count == 0)
                {
                    throw new ArgumentException(
                        "Select at least one qualifying service.");
                }

                var validServiceIds = await _context.Services
                    .Where(s =>
                        s.BusinessId == businessId &&
                        s.IsActive &&
                        qualifyingServiceIds.Contains(s.Id))
                    .Select(s => s.Id)
                    .ToListAsync();

                if (validServiceIds.Count != qualifyingServiceIds.Count)
                {
                    throw new ArgumentException(
                        "One or more selected services are invalid or inactive.");
                }
            }

            // Validate the reward service, if one was selected.
            if (dto.RewardServiceId.HasValue)
            {
                var rewardServiceExists = await _context.Services
                    .AnyAsync(s =>
                        s.Id == dto.RewardServiceId.Value &&
                        s.BusinessId == businessId &&
                        s.IsActive);

                if (!rewardServiceExists)
                {
                    throw new ArgumentException(
                        "The selected reward service is invalid or inactive.");
                }
            }

            // Load the existing programme and its service relationships.
            var program = await _context.LoyaltyPrograms
                .Include(p => p.QualifyingServices)
                .FirstOrDefaultAsync(p => p.BusinessId == businessId);

            if (program == null)
            {
                program = new LoyaltyProgram
                {
                    BusinessId = businessId,
                    CreatedAt = DateTime.UtcNow
                };

                _context.LoyaltyPrograms.Add(program);
            }

            // Update programme details.
            program.Name = dto.Name.Trim();
            program.IsActive = dto.IsActive;
            program.RequiredVisits = dto.RequiredVisits;
            program.RewardType = dto.RewardType;
            program.RewardValue = dto.RewardValue;
            program.RewardDescription = dto.RewardDescription.Trim();
            program.ExpiryDays = dto.ExpiryDays;
            program.QualificationType = dto.QualificationType;
            program.RewardServiceId = dto.RewardServiceId;
            program.UpdatedAt = DateTime.UtcNow;

            // Replace the qualifying service relationships.
            program.QualifyingServices.Clear();

            foreach (var serviceId in qualifyingServiceIds)
            {
                program.QualifyingServices.Add(new LoyaltyProgramService
                {
                    ServiceId = serviceId
                });
            }

            await _context.SaveChangesAsync();

            // Reload the programme so the DTO contains the saved relationships.
            var updatedProgram = await _context.LoyaltyPrograms
                .AsNoTracking()
                .Include(p => p.QualifyingServices)
                .FirstAsync(p => p.BusinessId == businessId);

            return MapToDto(updatedProgram);
        }

        private static LoyaltyProgramDto MapToDto(LoyaltyProgram program)
        {
            return new LoyaltyProgramDto
            {
                Id = program.Id,
                BusinessId = program.BusinessId,
                Name = program.Name,
                IsActive = program.IsActive,
                RequiredVisits = program.RequiredVisits,
                RewardType = program.RewardType,
                RewardValue = program.RewardValue,
                RewardDescription = program.RewardDescription,
                ExpiryDays = program.ExpiryDays,
                QualificationType = program.QualificationType,

                QualifyingServiceIds = program.QualifyingServices
                    .Select(s => s.ServiceId)
                    .ToList(),

                RewardServiceId = program.RewardServiceId,

                CreatedAt = program.CreatedAt,
                UpdatedAt = program.UpdatedAt
            };
        }

        public async Task<LoyaltyCustomerDto?> GetCustomerLoyaltyAsync(
    Guid businessId,
    string phoneNumber)
        {
            // Normalise the supplied phone number to E.164.
            var normalizedPhone = _phoneNumberNormalizer.Normalize(phoneNumber);

            // Get the business's loyalty programme.
            var program = await _context.LoyaltyPrograms
                .AsNoTracking()
                .Include(p => p.QualifyingServices)
                .FirstOrDefaultAsync(p => p.BusinessId == businessId);

            if (program == null)
                return null;

            if (program.RequiredVisits <= 0)
            {
                throw new InvalidOperationException(
                    "The loyalty programme has an invalid visit requirement.");
            }

            // Get the qualifying service IDs.
            var qualifyingServiceIds = program.QualifyingServices
                .Select(s => s.ServiceId)
                .ToList();

            // Count the customer's completed qualifying appointments.
            var appointmentsQuery = _context.Appointments
                .AsNoTracking()
                .Where(a =>
                    a.BusinessId == businessId &&
                    a.NormalizedCustomerPhone == normalizedPhone &&
                    a.Status == AppointmentStatus.Completed);

            if (program.QualificationType == LoyaltyQualificationType.SelectedServices)
            {
                appointmentsQuery = appointmentsQuery.Where(a =>
                    a.ServiceId.HasValue &&
                    qualifyingServiceIds.Contains(a.ServiceId.Value));
            }

            var totalCompletedVisits = await appointmentsQuery.CountAsync();

            // Calculate progress towards the next reward.
            var progress = totalCompletedVisits % program.RequiredVisits;

            var visitsRemaining = progress == 0
                ? program.RequiredVisits
                : program.RequiredVisits - progress;

            // Retrieve all rewards earned by this customer.
            var rewards = await _context.CustomerRewards
                .AsNoTracking()
                .Where(r =>
                    r.BusinessId == businessId &&
                    r.LoyaltyProgramId == program.Id &&
                    r.CustomerPhone == normalizedPhone)
                .OrderByDescending(r => r.EarnedAt)
                .ToListAsync();

            var now = DateTime.UtcNow;

            // Map rewards and account for rewards whose expiry date has passed.
            var rewardDtos = rewards.Select(r => new CustomerRewardDto
            {
                Id = r.Id,
                RewardDescription = r.RewardDescription,
                RewardType = r.RewardType,
                RewardValue = r.RewardValue,
                VisitMilestone = r.VisitMilestone,
                EarnedAt = r.EarnedAt,
                ExpiresAt = r.ExpiresAt,
                RedeemedAt = r.RedeemedAt,

                Status = r.Status == RewardStatus.Available &&
                         r.ExpiresAt.HasValue &&
                         r.ExpiresAt.Value <= now
                    ? RewardStatus.Expired
                    : r.Status

            }).ToList();

            // Only unexpired, available rewards can be redeemed.
            var availableRewards = rewardDtos
                .Where(r => r.Status == RewardStatus.Available)
                .ToList();

            return new LoyaltyCustomerDto
            {
                CustomerPhone = normalizedPhone,

                ProgramActive = program.IsActive,

                TotalCompletedVisits = totalCompletedVisits,

                RequiredVisits = program.RequiredVisits,

                Progress = progress,

                VisitsRemaining = visitsRemaining,

                HasAvailableReward = availableRewards.Any(),

                AvailableRewards = availableRewards,

                RewardHistory = rewardDtos
            };
        }

    }
}
