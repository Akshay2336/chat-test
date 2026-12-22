
using System.ComponentModel.DataAnnotations;

namespace AzurePdfChatbot.Api.Models;

// Holds the information submitted when a new business registers.
public class RegisterBusinessRequest
{
    [Required]
    [StringLength(150)]
    public string BusinessName { get; set; } = string.Empty;

    [Required]
    [StringLength(150)]
    public string FullName { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    // The original password is used only during registration
    // to generate a secure password hash.
    [Required]
    [MinLength(8)]
    public string Password { get; set; } = string.Empty;
}
