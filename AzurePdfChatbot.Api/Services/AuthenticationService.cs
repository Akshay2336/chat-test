
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using AzurePdfChatbot.Api.Data;
using AzurePdfChatbot.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace AzurePdfChatbot.Api.Services;

public class AuthenticationService
{
    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly IConfiguration _configuration;
    private readonly ILogger<AuthenticationService> _logger;

    public AuthenticationService(
        ApplicationDbContext context,
        IPasswordHasher<User> passwordHasher,
        IConfiguration configuration,
        ILogger<AuthenticationService> logger)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _configuration = configuration;
        _logger = logger;
    }

    // Authenticates a user and generates a JWT token.
    public async Task<LoginResponse?> LoginAsync(
        LoginRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            // Validate the incoming login request.
            if (string.IsNullOrWhiteSpace(request.Email) ||
                string.IsNullOrWhiteSpace(request.Password))
            {
                return null;
            }

            // Normalize the email before searching.
            string email = request.Email.Trim().ToLowerInvariant();

            // Find the user using the registered email.
            User? user = await _context.Users
                .FirstOrDefaultAsync(
                    u => u.Email == email,
                    cancellationToken);

            // Return null for invalid credentials.
            if (user == null || !user.IsActive)
            {
                return null;
            }

            // Verify the submitted password against the stored hash.
            var verificationResult =
                _passwordHasher.VerifyHashedPassword(
                    user,
                    user.PasswordHash,
                    request.Password);

            if (verificationResult == PasswordVerificationResult.Failed)
            {
                return null;
            }

            // Find the business associated with this user.
            Business? business = await _context.Businesses
                .FirstOrDefaultAsync(
                    b => b.BusinessId == user.BusinessId,
                    cancellationToken);

            // Prevent login if the business is inactive or unavailable.
            if (business == null || !business.IsActive)
            {
                return null;
            }

            // Read JWT configuration.
            string? secretKey = _configuration["Jwt:Key"];
            string? issuer = _configuration["Jwt:Issuer"];
            string? audience = _configuration["Jwt:Audience"];

            int expiryMinutes =
                _configuration.GetValue<int>("Jwt:ExpiryMinutes");

            // Ensure the required JWT settings are available.
            if (string.IsNullOrWhiteSpace(secretKey) ||
                string.IsNullOrWhiteSpace(issuer) ||
                string.IsNullOrWhiteSpace(audience) ||
                expiryMinutes <= 0)
            {
                throw new InvalidOperationException(
                    "JWT configuration is missing or invalid.");
            }

            // Decode the Base64 signing key.
            byte[] keyBytes;

            try
            {
                keyBytes = Convert.FromBase64String(secretKey);
            }
            catch (FormatException)
            {
                throw new InvalidOperationException(
                    "JWT signing key must be a valid Base64 string.");
            }

            // Require at least 256 bits for HMAC-SHA256.
            if (keyBytes.Length < 32)
            {
                throw new InvalidOperationException(
                    "JWT signing key must contain at least 32 bytes.");
            }

            // Create the signing key and credentials.
            var securityKey = new SymmetricSecurityKey(keyBytes);

            var signingCredentials = new SigningCredentials(
                securityKey,
                SecurityAlgorithms.HmacSha256);

            // Calculate token expiration.
            DateTime now = DateTime.UtcNow;
            DateTime expiresAt = now.AddMinutes(expiryMinutes);

            // Add user and business information to JWT claims.
            var claims = new List<Claim>
            {
                new(JwtRegisteredClaimNames.Sub, user.UserId.ToString()),
                new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
                new(ClaimTypes.NameIdentifier, user.UserId.ToString()),
                new(ClaimTypes.Name, user.FullName),
                new(ClaimTypes.Email, user.Email),
                new(ClaimTypes.Role, user.UserRole),
                new("businessId", user.BusinessId.ToString())
            };

            // Create the JWT token.
            var token = new JwtSecurityToken(
                issuer: issuer,
                audience: audience,
                claims: claims,
                notBefore: now,
                expires: expiresAt,
                signingCredentials: signingCredentials);

            // Convert the token into a string.
            string tokenString =
                new JwtSecurityTokenHandler().WriteToken(token);

            // Return the token and basic user information.
            return new LoginResponse
            {
                Token = tokenString,
                ExpiresAt = expiresAt,
                UserId = user.UserId,
                BusinessId = user.BusinessId,
                FullName = user.FullName,
                Email = user.Email,
                UserRole = user.UserRole
            };
        }
        catch (OperationCanceledException)
        {
            // Preserve request cancellation.
            throw;
        }
        catch (Exception ex)
        {
            // Log the original exception for troubleshooting.
            _logger.LogError(
                ex,
                "Login failed for email {Email}.",
                request.Email);

            // Preserve the original exception for the API handler.
            throw;
        }
    }
}
