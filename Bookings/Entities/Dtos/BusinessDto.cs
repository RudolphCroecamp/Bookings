using Bookings.Entities.Models;
using System.ComponentModel.DataAnnotations;

namespace Bookings.Entities.Dtos
{
    public class BusinessDto
    {
        // Business information
        [Required, MaxLength(100), MinLength(2)]
        public string Name { get; set; } = string.Empty;

        [Required, MaxLength(200), MinLength(2)]
        public string? Description { get; set; }

        public BusinessType Type { get; set; }

        // Contact information
        [Required, MaxLength(10), MinLength(10)]
        public string ContactNumber { get; set; } = string.Empty;

        [EmailAddress, MaxLength(100), MinLength(2)]
        public string? ContactEmail { get; set; }

        // Business address
        [MaxLength(100), MinLength(2)]
        public string? AddressLine1 { get; set; }
        [MaxLength(100), MinLength(2)]
        public string? AddressLine2 { get; set; }
        [Required, MaxLength(100), MinLength(2)]
        public string? City { get; set; }
        [Required, MaxLength(100), MinLength(2)]
        public string? Province { get; set; }

        [Required, DataType(DataType.PostalCode)]
        public string? PostalCode { get; set; }

        public List<OperatingHoursDto> OperatingHours { get; set; } = new();

        public List<ServiceDto> Services { get; set; } = new();

    }
}
