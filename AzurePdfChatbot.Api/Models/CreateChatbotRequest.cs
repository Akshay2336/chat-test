
using System.ComponentModel.DataAnnotations;

namespace AzurePdfChatbot.Api.Models;

public class CreateChatbotRequest
{
    // Name of the chatbot.
    [Required]
    [StringLength(100)]
    public string ChatbotName { get; set; } = string.Empty;

    // Optional welcome message displayed to visitors.
    [StringLength(500)]
    public string? WelcomeMessage { get; set; }

    // Optional instructions that control chatbot responses.
    [StringLength(4000)]
    public string? SystemPrompt { get; set; }
}
