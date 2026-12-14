using Bookings.Services;
using System.ComponentModel.DataAnnotations;

namespace Bookings.Entities.Models
{

    public class Business
    {
        [Key]
        public Guid BusinessId { get; set; } = Guid.Empty;

        // Business information
        [Required, MaxLength(100), MinLength(2)]
        public string Name { get; set; } = string.Empty;

        [Required, MaxLength(200), MinLength(2)]
        public string? Description { get; set; }

        public BusinessType Type { get; set; }

        // Contact information
        [Required, MaxLength(10), MinLength(10)]
        public string ContactNumber { get; set; } = string.Empty;

        // WhatsApp integration (temporary test setup)
        [MaxLength(100)]
        public string? WhatsAppPhoneNumberId { get; set; }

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

        public string Country { get; set; } = "South Africa";

        // Time zone used for appointments
        public string TimeZoneId { get; set; } = "Africa/Johannesburg";

        // Business settings
        public bool IsActive { get; set; } = true;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? UpdatedAt { get; set; } = null;

        // Business owner
        [Required]
        public Guid OwnerId { get; set; }

        public User Owner { get; set; } = null!;

        // Relationships
        public ICollection<OperatingHours> OperatingHours { get; set; } = new List<OperatingHours>();

        public ICollection<Service> Services { get; set; } = new List<Service>();

        public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
    }


    public enum BusinessType
    {
        HairSalon = 0,
        NailSalon = 1,
        Barbershop = 2,
        Spa = 3,
        MassageTherapy = 4,
        PersonalTraining = 5,
        Restaurant = 6,
        Other = 7

    }

}
