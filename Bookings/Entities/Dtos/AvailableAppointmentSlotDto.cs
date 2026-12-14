namespace Bookings.Entities.Dtos
{
    public class AvailableAppointmentSlotDto
    {
        public DateTime StartTimeUtc { get; set; }

        public DateTime EndTimeUtc { get; set; }

        public string StartTimeLocal { get; set; } = string.Empty;

        public string EndTimeLocal { get; set; } = string.Empty;
    }
}
