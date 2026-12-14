using Bookings.Entities.Models;
using System.ComponentModel.DataAnnotations;

namespace Bookings.Entities.Dtos
{
    public class AppointmentResponseDto
    {
        public int Id { get; set; }

        [Required]
        public Guid BusinessId { get; set; } = Guid.Empty;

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

    }
}
