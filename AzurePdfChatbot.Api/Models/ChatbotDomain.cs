
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AzurePdfChatbot.Api.Models;

[Table("ChatbotDomains", Schema = "dbo")]
public class ChatbotDomain
{
    // Primary key of the domain record.
    [Key]
    public Guid DomainId { get; set; }

    // Business that owns this domain.
    public Guid BusinessId { get; set; }

    // Chatbot associated with this domain.
    public Guid ChatbotId { get; set; }

    // Website domain allowed to use the chatbot.
    [Required]
    public string Domain { get; set; } = string.Empty;

    // Indicates whether this domain is allowed.
    public bool IsActive { get; set; }

    // Date and time the domain was registered.
    public DateTime CreatedAt { get; set; }
}
