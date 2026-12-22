namespace AzurePdfChatbot.Api.Models;

// Represents a document returned by the document listing API.
public class DocumentListResponse
{
    // Unique document identifier.
    public Guid DocumentId { get; set; }

    // Chatbot associated with the document.
    public Guid ChatbotId { get; set; }

    // Original uploaded file name.
    public string FileName { get; set; } = string.Empty;

    // Source type, such as PDF.
    public string SourceType { get; set; } = string.Empty;

    // Current processing status.
    public string ProcessingStatus { get; set; } = string.Empty;

    // Date and time when the document was uploaded.
    public DateTime UploadedAt { get; set; }
}