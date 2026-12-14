
using Bookings.Data;
using Bookings.Entities.Dtos;
using Bookings.Entities.Models;
using Microsoft.EntityFrameworkCore;

namespace Bookings.Services
{
    public class BusinessService
    {
        private readonly BookingDbContext _context;

        public BusinessService(BookingDbContext context)
        {
            _context = context;
        }

        // GET ALL BUSINESSES OWNED BY THE CURRENT USER
        public async Task<List<BusinessResponseDto>> GetAllBusinesses(
            Guid ownerId,
            PaginationDto pagination)
        {
            var businesses = await _context.Businesses
                .Where(b => b.OwnerId == ownerId)
                .Include(b => b.Services)
                .Include(b => b.OperatingHours)
                .OrderBy(b => b.BusinessId)
                .Skip((pagination.page - 1) * pagination.limit)
                .Take(pagination.limit)
                .ToListAsync();

            return businesses.Select(MapBusinessToDto).ToList();
        }

        // GET BUSINESS BY ID - OWNER ONLY
        public async Task<BusinessResponseDto> GetbusinessById(
            Guid businessId,
            Guid ownerId)
        {
            var business = await _context.Businesses
                .Include(b => b.Services)
                .Include(b => b.OperatingHours)
                .FirstOrDefaultAsync(b =>
                    b.BusinessId == businessId &&
                    b.OwnerId == ownerId);

            if (business == null)
            {
                throw new InvalidOperationException("Business not found.");
            }

            return MapBusinessToDto(business);
        }

        // GET BUSINESSES BELONGING TO OWNER
        public async Task<List<BusinessResponseDto>> GetMyBusinesses(Guid ownerId)
        {
            var businesses = await _context.Businesses
                .Include(b => b.OperatingHours)
                .Include(b => b.Services)
                .Where(b => b.OwnerId == ownerId)
                .ToListAsync();

            return businesses.Select(MapBusinessToDto).ToList();
        }

        // CREATE BUSINESS
        public async Task<BusinessResponseDto> CreateBusiness(
            BusinessDto dto,
            Guid ownerId)
        {
            var ownerExists = await _context.Users
                .AnyAsync(u => u.UserId == ownerId);

            if (!ownerExists)
            {
                throw new KeyNotFoundException(
                    $"User with ID {ownerId} does not exist.");
            }

            var newBusiness = new Business
            {
                OwnerId = ownerId,
                BusinessId = Guid.NewGuid(),
                Name = dto.Name,
                Description = dto.Description,
                Type = dto.Type,
                ContactNumber = dto.ContactNumber,
                ContactEmail = dto.ContactEmail,
                AddressLine1 = dto.AddressLine1,
                AddressLine2 = dto.AddressLine2,
                City = dto.City,
                Province = dto.Province,
                PostalCode = dto.PostalCode,
                CreatedAt = DateTime.UtcNow,

                OperatingHours = CreateDefaultOperatingHours(dto.OperatingHours),
                Services = CreateDefaultServices(dto.Services)
            };

            _context.Businesses.Add(newBusiness);

            await _context.SaveChangesAsync();

            return MapBusinessToDto(newBusiness);
        }

        // UPDATE BUSINESS - OWNER ONLY
        public async Task<Business> UpdateBusiness(
            Guid businessId,
            Guid ownerId,
            UpdateBusinessDto dto)
        {
            var business = await _context.Businesses
                .FirstOrDefaultAsync(b =>
                    b.BusinessId == businessId &&
                    b.OwnerId == ownerId);

            if (business == null)
            {
                throw new InvalidOperationException("Business not found.");
            }

            business.Name = dto.Name;
            business.Description = dto.Description;
            business.Type = dto.Type;
            business.ContactNumber = dto.ContactNumber;
            business.ContactEmail = dto.ContactEmail;
            business.AddressLine1 = dto.AddressLine1;
            business.AddressLine2 = dto.AddressLine2;
            business.City = dto.City;
            business.Province = dto.Province;
            business.PostalCode = dto.PostalCode;

            business.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return business;
        }

        // GET OPERATING HOURS - OWNER ONLY
        public async Task<List<OperatingHoursResponseDto>> GetOperatingHours(
            Guid businessId,
            Guid ownerId)
        {
            var businessExists = await _context.Businesses
                .AnyAsync(b =>
                    b.BusinessId == businessId &&
                    b.OwnerId == ownerId);

            if (!businessExists)
            {
                throw new InvalidOperationException("Business not found.");
            }

            var operatingHours = await _context.OperatingHours
                .Where(o =>
                    o.BusinessId == businessId &&
                    o.Business.OwnerId == ownerId)
                .OrderBy(o => o.DayOfWeek == DayOfWeek.Sunday
                    ? 7
                    : (int)o.DayOfWeek)
                .Select(o => new OperatingHoursResponseDto
                {
                    Id = o.Id,
                    DayOfWeek = o.DayOfWeek,
                    OpeningTime = o.OpeningTime,
                    ClosingTime = o.ClosingTime,
                    IsClosed = o.IsClosed
                })
                .ToListAsync();

            return operatingHours;
        }

        // UPDATE OPERATING HOURS - OWNER ONLY
        public async Task<bool> UpdateOperatingHours(
            Guid businessId,
            Guid ownerId,
            List<OperatingHoursDto> hours)
        {
            var business = await _context.Businesses
                .Include(b => b.OperatingHours)
                .FirstOrDefaultAsync(b =>
                    b.BusinessId == businessId &&
                    b.OwnerId == ownerId);

            if (business == null)
            {
                return false;
            }

            if (hours.Select(h => h.DayOfWeek).Distinct().Count() != hours.Count)
            {
                throw new ArgumentException(
                    "Each day of the week can only appear once.");
            }

            foreach (var hour in hours)
            {
                if (!hour.IsClosed)
                {
                    if (hour.OpeningTime == null || hour.ClosingTime == null)
                    {
                        throw new ArgumentException(
                            "Opening and closing times are required.");
                    }

                    if (hour.ClosingTime <= hour.OpeningTime)
                    {
                        throw new ArgumentException(
                            "Closing time must be after opening time.");
                    }
                }
            }

            foreach (var hour in hours)
            {
                var existingHours = business.OperatingHours
                    .FirstOrDefault(h => h.DayOfWeek == hour.DayOfWeek);

                if (existingHours == null)
                {
                    business.OperatingHours.Add(new OperatingHours
                    {
                        DayOfWeek = hour.DayOfWeek,
                        IsClosed = hour.IsClosed,
                        OpeningTime = hour.IsClosed ? null : hour.OpeningTime,
                        ClosingTime = hour.IsClosed ? null : hour.ClosingTime
                    });
                }
                else
                {
                    existingHours.IsClosed = hour.IsClosed;
                    existingHours.OpeningTime =
                        hour.IsClosed ? null : hour.OpeningTime;
                    existingHours.ClosingTime =
                        hour.IsClosed ? null : hour.ClosingTime;
                }
            }

            business.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return true;
        }

        // CREATE DEFAULT OPERATING HOURS
        private static List<OperatingHours> CreateDefaultOperatingHours(
            List<OperatingHoursDto> hours)
        {
            return hours.Select(day => new OperatingHours
            {
                DayOfWeek = day.DayOfWeek,
                IsClosed = day.IsClosed,
                OpeningTime = day.IsClosed ? null : day.OpeningTime,
                ClosingTime = day.IsClosed ? null : day.ClosingTime
            }).ToList();
        }

        // CREATE DEFAULT SERVICES
        private static List<Service> CreateDefaultServices(
            List<ServiceDto> services)
        {
            return services.Select(service => new Service
            {
                Name = service.Name,
                Description = service.Description,
                Price = service.Price,
                DurationMinutes = service.DurationMinutes,
                IsActive = service.IsActive
            }).ToList();
        }

        // UPDATE SERVICES - OWNER ONLY
        public async Task<bool> UpdateServices(
            Guid businessId,
            Guid ownerId,
            List<UpdateServiceDto> services)
        {
            var business = await _context.Businesses
                .Include(b => b.Services)
                .FirstOrDefaultAsync(b =>
                    b.BusinessId == businessId &&
                    b.OwnerId == ownerId);

            if (business == null)
            {
                return false;
            }

            var duplicateIds = services
                .Where(s => s.Id > 0)
                .GroupBy(s => s.Id)
                .Any(g => g.Count() > 1);

            if (duplicateIds)
            {
                throw new ArgumentException(
                    "Duplicate service IDs are not allowed.");
            }

            foreach (var serviceDto in services)
            {
                if (string.IsNullOrWhiteSpace(serviceDto.Name))
                {
                    throw new ArgumentException("Service name is required.");
                }

                if (serviceDto.Name.Length < 2 ||
                    serviceDto.Name.Length > 100)
                {
                    throw new ArgumentException(
                        "Service name must be between 2 and 100 characters.");
                }

                if (serviceDto.Description != null &&
                    (serviceDto.Description.Length < 2 ||
                     serviceDto.Description.Length > 250))
                {
                    throw new ArgumentException(
                        "Description must be between 2 and 250 characters.");
                }

                if (serviceDto.Price < 0)
                {
                    throw new ArgumentException(
                        "Service price cannot be negative.");
                }

                if (serviceDto.DurationMinutes <= 0)
                {
                    throw new ArgumentException(
                        "Service duration must be greater than zero.");
                }
            }

            foreach (var serviceDto in services)
            {
                if (serviceDto.Id == 0)
                {
                    business.Services.Add(new Service
                    {
                        Name = serviceDto.Name,
                        Description = serviceDto.Description,
                        Price = serviceDto.Price,
                        DurationMinutes = serviceDto.DurationMinutes,
                        IsActive = serviceDto.IsActive
                    });
                }
                else
                {
                    var existingService = business.Services
                        .FirstOrDefault(s => s.Id == serviceDto.Id);

                    if (existingService == null)
                    {
                        throw new ArgumentException(
                            $"Service with ID {serviceDto.Id} does not belong to this business.");
                    }

                    existingService.Name = serviceDto.Name;
                    existingService.Description = serviceDto.Description;
                    existingService.Price = serviceDto.Price;
                    existingService.DurationMinutes = serviceDto.DurationMinutes;
                    existingService.IsActive = serviceDto.IsActive;
                }
            }

            business.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return true;
        }

        // GET SERVICES - OWNER ONLY
        public async Task<List<ServiceResponseDto>> GetServices(
            Guid businessId,
            Guid ownerId)
        {
            var businessExists = await _context.Businesses
                .AnyAsync(b =>
                    b.BusinessId == businessId &&
                    b.OwnerId == ownerId);

            if (!businessExists)
            {
                throw new InvalidOperationException("Business not found.");
            }

            var services = await _context.Services
                .Where(s =>
                    s.BusinessId == businessId &&
                    s.Business.OwnerId == ownerId)
                .OrderBy(s => s.Name)
                .Select(s => new ServiceResponseDto
                {
                    Id = s.Id,
                    Name = s.Name,
                    Description = s.Description,
                    Price = s.Price,
                    DurationMinutes = s.DurationMinutes,
                    IsActive = s.IsActive
                })
                .ToListAsync();

            return services;
        }

        // DEACTIVATE SERVICE - OWNER ONLY
        public async Task<bool> DeactivateService(
            Guid businessId,
            Guid ownerId,
            int serviceId)
        {
            var service = await _context.Services
                .FirstOrDefaultAsync(s =>
                    s.Id == serviceId &&
                    s.BusinessId == businessId &&
                    s.Business.OwnerId == ownerId);

            if (service == null)
            {
                return false;
            }

            service.IsActive = false;

            await _context.SaveChangesAsync();

            return true;
        }

        // SHARED BUSINESS DTO MAPPING
        private static BusinessResponseDto MapBusinessToDto(Business business)
        {
            return new BusinessResponseDto
            {
                BusinessId = business.BusinessId,
                Name = business.Name,
                Description = business.Description,
                Type = (int)business.Type,
                ContactNumber = business.ContactNumber,
                ContactEmail = business.ContactEmail,
                AddressLine1 = business.AddressLine1,
                AddressLine2 = business.AddressLine2,
                City = business.City,
                Province = business.Province,
                PostalCode = business.PostalCode,
                Country = business.Country,
                TimeZoneId = business.TimeZoneId,
                IsActive = business.IsActive,

                OperatingHours = business.OperatingHours.Select(o =>
                    new OperatingHoursResponseDto
                    {
                        Id = o.Id,
                        DayOfWeek = o.DayOfWeek,
                        OpeningTime = o.OpeningTime,
                        ClosingTime = o.ClosingTime,
                        IsClosed = o.IsClosed
                    }).ToList(),

                Services = business.Services.Select(s =>
                    new ServiceResponseDto
                    {
                        Id = s.Id,
                        Name = s.Name,
                        Description = s.Description,
                        Price = s.Price,
                        DurationMinutes = s.DurationMinutes,
                        IsActive = s.IsActive
                    }).ToList()
            };
        }
    }
}
