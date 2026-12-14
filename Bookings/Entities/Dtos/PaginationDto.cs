namespace Bookings.Entities.Dtos
{
    public class PaginationDto
    {
        public int page { get; set; } = 1;
        public int limit { get; set; } = 20;
    }
}
