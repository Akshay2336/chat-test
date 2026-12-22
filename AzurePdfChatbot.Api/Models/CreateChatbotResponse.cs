
namespace AzurePdfChatbot.Api.Models;

public class CreateChatbotResponse
{
    public Guid ChatbotId { get; set; }

    public Guid PublicId { get; set; }

    public Guid BusinessId { get; set; }

    public Guid CreatedByUserId { get; set; }

    public string ChatbotName { get; set; } = string.Empty;

    public string? WelcomeMessage { get; set; }

    public string? SystemPrompt { get; set; }

    public DateTime CreatedAt { get; set; }

    public bool IsActive { get; set; }
}
