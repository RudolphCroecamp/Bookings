
using Bookings.Entities.Dtos;
using Bookings.Entities.Models;
using Bookings.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Bookings.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly IConfiguration _configuration;

        public AuthController(
            IAuthService authService,
            IConfiguration configuration)
        {
            _authService = authService;
            _configuration = configuration;
        }

        // POST: api/auth/register
        [HttpPost("register")]
        public async Task<ActionResult<AuthResponseDto>> Register([FromBody] RegisterDto dto)
        {
            try
            {
                var result = await _authService.Register(dto);

                SetRefreshTokenCookie(result);

                return StatusCode(
                    StatusCodes.Status201Created,
                    result.Response
                );
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }

        // POST: api/auth/login
        [HttpPost("login")]
        public async Task<ActionResult<AuthResponseDto>> Login([FromBody] LoginDto dto)
        {
            try
            {
                var result = await _authService.Login(dto);

                SetRefreshTokenCookie(result);

                return Ok(result.Response);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
        }

        // POST: api/auth/refresh
        [HttpPost("refresh")]
        public async Task<ActionResult<AuthResponseDto>> Refresh()
        {
            string? refreshToken = Request.Cookies["refreshToken"];

            if (string.IsNullOrWhiteSpace(refreshToken))
                return Unauthorized(new { message = "Refresh token is missing." });

            var result = await _authService.Refresh(refreshToken);

            if (result == null)
            {
                ClearRefreshTokenCookie();

                return Unauthorized(new { message = "Invalid or expired refresh token." });
            }

            SetRefreshTokenCookie(result);

            return Ok(result.Response);
        }

        // POST: api/auth/logout
        [HttpPost("logout")]
        public async Task<IActionResult> Logout()
        {
            string? refreshToken = Request.Cookies["refreshToken"];

            if (!string.IsNullOrWhiteSpace(refreshToken))
            {
                await _authService.Logout(refreshToken);
            }

            ClearRefreshTokenCookie();

            return NoContent();
        }

        // SET REFRESH TOKEN COOKIE
        private void SetRefreshTokenCookie(AuthResult result)
        {
            var cookieOptions = new CookieOptions
            {
                HttpOnly = true,
                Secure = true,
                SameSite = SameSiteMode.None,
                Expires = result.RefreshTokenExpiresAt,
                Path = "/api/auth"
            };

            Response.Cookies.Append(
                "refreshToken",
                result.RefreshToken,
                cookieOptions
            );
        }

        // CLEAR REFRESH TOKEN COOKIE
        private void ClearRefreshTokenCookie()
        {
            Response.Cookies.Delete(
                "refreshToken",
                new CookieOptions
                {
                    HttpOnly = true,
                    Secure = true,
                    SameSite = SameSiteMode.None,
                    Path = "/api/auth"
                }
            );
        }
    }
}
