
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AzurePdfChatbot.Api.Models;

[Table("Businesses", Schema = "dbo")]
public class Business
{
    // Primary key of the business.
    [Key]
    public Guid BusinessId { get; set; }

    // Name of the registered business.
    [Required]
    public string BusinessName { get; set; } = string.Empty;

    // Business email address.
    [Required]
    public string Email { get; set; } = string.Empty;

    // Business registration date and time.
    public DateTime CreatedAt { get; set; }

    // Indicates whether the business is active.
    public bool IsActive { get; set; }
}
