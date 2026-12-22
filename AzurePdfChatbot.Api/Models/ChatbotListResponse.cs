namespace AzurePdfChatbot.Api.Models;

public class ChatbotListResponse
{
    public Guid ChatbotId { get; set; }

    public Guid PublicId { get; set; }

    public string ChatbotName { get; set; } = string.Empty;

    public string? WelcomeMessage { get; set; }

    public DateTime CreatedAt { get; set; }

    public bool IsActive { get; set; }
}