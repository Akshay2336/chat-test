using System.ComponentModel.DataAnnotations;

namespace AzurePdfChatbot.Api.Models;

public class UpdateChatbotRequest
{
    [Required]
    [StringLength(100)]
    public string ChatbotName { get; set; } = string.Empty;

    [StringLength(500)]
    public string? WelcomeMessage { get; set; }

    [StringLength(4000)]
    public string? SystemPrompt { get; set; }
}