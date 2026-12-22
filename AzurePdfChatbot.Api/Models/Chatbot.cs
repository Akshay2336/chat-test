
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AzurePdfChatbot.Api.Models;

[Table("Chatbots", Schema = "dbo")]
public class Chatbot
{
    // Primary key of the chatbot.
    [Key]
    public Guid ChatbotId { get; set; }

    // Business that owns this chatbot.
    public Guid BusinessId { get; set; }

    // User who created the chatbot (optional).
    public Guid? CreatedByUserId { get; set; }

    // Display name of the chatbot.
    [Required]
    public string ChatbotName { get; set; } = string.Empty;

    // Public identifier used by the embedded chatbot.
    public Guid PublicId { get; set; }

    // Welcome message displayed to visitors.
    public string? WelcomeMessage { get; set; }

    // Instructions that control AI responses.
    public string? SystemPrompt { get; set; }

    // Chatbot creation date and time.
    public DateTime CreatedAt { get; set; }

    // Indicates whether the chatbot is active.
    public bool IsActive { get; set; }
}
