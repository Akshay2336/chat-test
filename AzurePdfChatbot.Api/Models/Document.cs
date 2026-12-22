
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AzurePdfChatbot.Api.Models;

[Table("Documents", Schema = "dbo")]
public class Document
{
    // Primary key of the document.
    [Key]
    public Guid DocumentId { get; set; }

    // Business that owns this document.
    public Guid BusinessId { get; set; }

    // Chatbot associated with this document.
    public Guid ChatbotId { get; set; }

    // Original uploaded file name.
    [Required]
    public string FileName { get; set; } = string.Empty;

    // File name or path stored in Azure Blob Storage.
    [Required]
    public string BlobName { get; set; } = string.Empty;

    // Source type, such as PDF or Website.
    [Required]
    public string SourceType { get; set; } = string.Empty;

    // Current document processing status.
    [Required]
    public string ProcessingStatus { get; set; } = string.Empty;

    // Document upload date and time.
    public DateTime UploadedAt { get; set; }
}
