
namespace AzurePdfChatbot.Api.Models;

public class DocumentUploadResponse
{
    public Guid DocumentId { get; set; }

    public Guid ChatbotId { get; set; }

    public string FileName { get; set; } = string.Empty;

    public string ProcessingStatus { get; set; } = string.Empty;

    public DateTime UploadedAt { get; set; }
}
