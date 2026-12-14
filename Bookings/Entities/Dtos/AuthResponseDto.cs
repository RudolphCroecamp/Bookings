namespace Bookings.Entities.Dtos
{
    public class AuthResponseDto
    {
        public Guid UserId { get; set; }

        public string Email { get; set; } = string.Empty;

        public string AccessToken { get; set; } = string.Empty;

        public DateTime AccessTokenExpiresAt { get; set; }
    }
}
