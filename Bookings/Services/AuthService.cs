
using Bookings.Data;
using Bookings.Entities.Dtos;
using Bookings.Entities.Models;
using Bookings.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

namespace Bookings.Services
{
    public class AuthService : IAuthService
    {
        private readonly BookingDbContext _context;
        private readonly PasswordHasher<User> _passwordHasher;
        private readonly IConfiguration _configuration;

        public AuthService(BookingDbContext context, PasswordHasher<User> passwordHasher, IConfiguration configuration)
        {
            _context = context;
            _passwordHasher = passwordHasher;
            _configuration = configuration;
        }

        // REGISTER
        public async Task<AuthResult> Register(RegisterDto dto)
        {
            string normalizedEmail = dto.Email.Trim().ToUpperInvariant();

            bool emailExists = await _context.Users
                .AnyAsync(u => u.NormalizedEmail == normalizedEmail);

            if (emailExists)
            {
                throw new InvalidOperationException(
                    "An account with this email address already exists.");
            }

            var user = new User
            {
                UserId = Guid.NewGuid(),
                FirstName = dto.FirstName.Trim(),
                LastName = dto.LastName.Trim(),
                Email = dto.Email.Trim(),
                NormalizedEmail = normalizedEmail,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            user.PasswordHash = _passwordHasher.HashPassword(
                user,
                dto.Password
            );

            var result = CreateAuthResult(user);

            var refreshToken = CreateRefreshToken(user, result);

            _context.Users.Add(user);
            _context.RefreshTokens.Add(refreshToken);

            await _context.SaveChangesAsync();

            return result;
        }

        // LOGIN
        public async Task<AuthResult> Login(LoginDto dto)
        {
            string normalizedEmail = dto.Email.Trim().ToUpperInvariant();

            var user = await _context.Users
                .FirstOrDefaultAsync(u =>
                    u.NormalizedEmail == normalizedEmail);

            if (user == null || !user.IsActive)
            {
                throw new UnauthorizedAccessException(
                    "Invalid email or password.");
            }

            var verificationResult = _passwordHasher.VerifyHashedPassword(
                user,
                user.PasswordHash,
                dto.Password
            );

            if (verificationResult == PasswordVerificationResult.Failed)
            {
                throw new UnauthorizedAccessException(
                    "Invalid email or password.");
            }

            var result = CreateAuthResult(user);

            var refreshToken = CreateRefreshToken(user, result);

            _context.RefreshTokens.Add(refreshToken);

            await _context.SaveChangesAsync();

            return result;
        }

        // REFRESH ACCESS TOKEN
        public async Task<AuthResult?> Refresh(string refreshToken)
        {
            if (string.IsNullOrWhiteSpace(refreshToken))
                return null;

            string tokenHash = HashToken(refreshToken);

            var existingToken = await _context.RefreshTokens
                .Include(r => r.User)
                .FirstOrDefaultAsync(r => r.TokenHash == tokenHash);

            if (existingToken == null ||
                existingToken.IsRevoked ||
                existingToken.ExpiresAt <= DateTime.UtcNow ||
                !existingToken.User.IsActive)
            {
                return null;
            }

            // Revoke the old refresh token.
            existingToken.RevokedAt = DateTime.UtcNow;

            var result = CreateAuthResult(existingToken.User);

            // Issue a new refresh token.
            var newRefreshToken = CreateRefreshToken(
                existingToken.User,
                result
            );

            _context.RefreshTokens.Add(newRefreshToken);

            await _context.SaveChangesAsync();

            return result;
        }

        // LOGOUT
        public async Task Logout(string refreshToken)
        {
            if (string.IsNullOrWhiteSpace(refreshToken))
                return;

            string tokenHash = HashToken(refreshToken);

            var existingToken = await _context.RefreshTokens
                .FirstOrDefaultAsync(r => r.TokenHash == tokenHash);

            if (existingToken == null || existingToken.IsRevoked)
                return;

            existingToken.RevokedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
        }

        // CREATE ACCESS TOKEN
        private AuthResult CreateAuthResult(User user)
        {
            var issuer = _configuration["Jwt:Issuer"]
                ?? throw new InvalidOperationException("JWT issuer is missing.");

            var audience = _configuration["Jwt:Audience"]
                ?? throw new InvalidOperationException("JWT audience is missing.");

            var secretKey = _configuration["Jwt:SecretKey"]
                ?? throw new InvalidOperationException("JWT secret key is missing.");

            int accessTokenMinutes = int.Parse(
                _configuration["Jwt:AccessTokenMinutes"] ?? "15"
            );

            int refreshTokenDays = int.Parse(
                _configuration["Jwt:RefreshTokenDays"] ?? "30"
            );

            var expiresAt = DateTime.UtcNow.AddMinutes(accessTokenMinutes);

            var claims = new List<Claim>
            {
                new Claim(
                    ClaimTypes.NameIdentifier,
                    user.UserId.ToString()
                ),
                new Claim(
                    ClaimTypes.Email,
                    user.Email
                )
            };

            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(secretKey)
            );

            var credentials = new SigningCredentials(
                key,
                SecurityAlgorithms.HmacSha256
            );

            var token = new JwtSecurityToken(
                issuer: issuer,
                audience: audience,
                claims: claims,
                expires: expiresAt,
                signingCredentials: credentials
            );

            var accessToken = new JwtSecurityTokenHandler()
                .WriteToken(token);

            return new AuthResult
            {
                Response = new AuthResponseDto
                {
                    UserId = user.UserId,
                    Email = user.Email,
                    AccessToken = accessToken,
                    AccessTokenExpiresAt = expiresAt
                },
                RefreshTokenExpiresAt = DateTime.UtcNow.AddDays(
                    refreshTokenDays
                )
            };
        }

        // CREATE REFRESH TOKEN
        private RefreshToken CreateRefreshToken(
            User user,
            AuthResult result)
        {
            // Generate a cryptographically secure random token.
            string rawToken = Convert.ToBase64String(
                RandomNumberGenerator.GetBytes(64)
            );

            result.RefreshToken = rawToken;

            return new RefreshToken
            {
                RefreshTokenId = Guid.NewGuid(),
                UserId = user.UserId,
                TokenHash = HashToken(rawToken),
                CreatedAt = DateTime.UtcNow,
                ExpiresAt = result.RefreshTokenExpiresAt
            };
        }

        // HASH REFRESH TOKEN
        private static string HashToken(string token)
        {
            byte[] hash = SHA256.HashData(
                Encoding.UTF8.GetBytes(token)
            );

            return Convert.ToHexString(hash);
        }
    }
}
