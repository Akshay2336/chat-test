
namespace AzurePdfChatbot.Api.Models;

// Contains the information returned after successful login.
public class LoginResponse
{
    // JWT token used to authenticate future API requests.
    public string Token { get; set; } = string.Empty;

    // Token expiration time in UTC.
    public DateTime ExpiresAt { get; set; }

    // Logged-in user's information.
    public Guid UserId { get; set; }
    public Guid BusinessId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string UserRole { get; set; } = string.Empty;
}
