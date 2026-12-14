using Bookings.Entities.Dtos;
using Bookings.Entities.Models;

namespace Bookings.Interfaces
{
    public interface IAuthService
    {
        Task<AuthResult> Register(RegisterDto dto);

        Task<AuthResult> Login(LoginDto dto);

        Task<AuthResult?> Refresh(string refreshToken);

        Task Logout(string refreshToken);
    }
}
