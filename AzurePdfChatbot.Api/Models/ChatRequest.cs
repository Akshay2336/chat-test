namespace AzurePdfChatbot.Api.Models;

public class ChatRequest
{
    // Public identifier of the chatbot receiving the question.
    public Guid PublicId { get; set; }

    // Question submitted by the visitor.
    public string Question { get; set; } = string.Empty;
}