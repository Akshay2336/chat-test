
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AzurePdfChatbot.Api.Models;

[Table("Users", Schema = "dbo")]
public class User
{
    [Key]
    public Guid UserId { get; set; }

    public Guid BusinessId { get; set; }

    [Required]
    public string FullName { get; set; } = string.Empty;

    [Required]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string UserRole { get; set; } = string.Empty;

    // Stores the securely hashed password, never the original password.
    [Required]
    public string PasswordHash { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }

    public bool IsActive { get; set; }
}
