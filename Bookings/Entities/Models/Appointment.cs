using System.ComponentModel.DataAnnotations;

namespace Bookings.Entities.Models
{

    public class Appointment
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public Guid BusinessId { get; set; } = Guid.Empty;

        // Nullable for historical appointments
        public int? ServiceId { get; set; }

        [Required]
        public DateTime StartTime { get; set; }

        [Required]
        public DateTime EndTime { get; set; }

        [Required]
        public string CustomerName { get; set; } = string.Empty;

        [Required]
        public string CustomerPhone { get; set; } = string.Empty;

        [Required]
        public AppointmentStatus Status { get; set; } = AppointmentStatus.Pending;

        public BookingSource BookingSource { get; set; }

        public string NormalizedCustomerPhone { get; set; } = string.Empty;

        public Service? Service { get; set; }

        public Business Business { get; set; } = null!;
    }

    public enum AppointmentStatus
    {
        Pending = 0,
        Confirmed = 1,
        Cancelled = 2,
        Completed = 3
    }
}
