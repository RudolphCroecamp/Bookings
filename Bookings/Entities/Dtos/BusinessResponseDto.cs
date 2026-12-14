namespace Bookings.Entities.Dtos
{

    public class BusinessResponseDto
    {
        public Guid BusinessId { get; set; }

        public string Name { get; set; } = string.Empty;

        public string? Description { get; set; }

        public int Type { get; set; }

        public string ContactNumber { get; set; } = string.Empty;

        public string? ContactEmail { get; set; }

        public string? AddressLine1 { get; set; }

        public string? AddressLine2 { get; set; }

        public string? City { get; set; }

        public string? Province { get; set; }

        public string? PostalCode { get; set; }

        public string Country { get; set; } = string.Empty;

        public string TimeZoneId { get; set; } = string.Empty;

        public bool IsActive { get; set; }

        public ICollection<OperatingHoursResponseDto> OperatingHours { get; set; } = new List<OperatingHoursResponseDto>();
        public ICollection<ServiceResponseDto> Services { get; set; } = new List<ServiceResponseDto>();
    }

}
