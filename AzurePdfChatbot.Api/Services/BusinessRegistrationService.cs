
using AzurePdfChatbot.Api.Data;
using AzurePdfChatbot.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace AzurePdfChatbot.Api.Services;

public class BusinessRegistrationService
{
    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher<User> _passwordHasher;

    public BusinessRegistrationService(
        ApplicationDbContext context,
        IPasswordHasher<User> passwordHasher)
    {
        _context = context;
        _passwordHasher = passwordHasher;
    }

    // Registers a business and its owner in one database transaction.
    public async Task<(bool Success, string Message)> RegisterAsync(
        RegisterBusinessRequest request)
    {
        // Normalize the email so that comparisons are case-insensitive.
        string email = request.Email.Trim().ToLowerInvariant();

        // Prevent registration with an email already used by another user.
        bool emailExists = await _context.Users
            .AnyAsync(u => u.Email == email);

        if (emailExists)
        {
            return (false, "This email address is already registered.");
        }

        // Begin a transaction so both records are saved together.
        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            // Create the business record.
            var business = new Business
            {
                BusinessId = Guid.NewGuid(),
                BusinessName = request.BusinessName.Trim(),
                Email = email,
                CreatedAt = DateTime.UtcNow,
                IsActive = true
            };

            // Create the owner user record.
            var user = new User
            {
                UserId = Guid.NewGuid(),
                BusinessId = business.BusinessId,
                FullName = request.FullName.Trim(),
                Email = email,
                UserRole = "Owner",
                CreatedAt = DateTime.UtcNow,
                IsActive = true
            };

            // Hash the password. Never store the original password.
            user.PasswordHash = _passwordHasher.HashPassword(
                user,
                request.Password);

            // Add both records to the database context.
            _context.Businesses.Add(business);
            _context.Users.Add(user);

            // Save both records.
            await _context.SaveChangesAsync();

            // Commit the transaction after successful saving.
            await transaction.CommitAsync();

            return (true, "Business registered successfully.");
        }
        catch
        {
            // Roll back both records if registration fails.
            await transaction.RollbackAsync();

            throw;
        }
    }
}
