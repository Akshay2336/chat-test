
using Azure.Search.Documents.Indexes;
using Azure.Search.Documents.Indexes.Models;

namespace AzurePdfChatbot.Api.Models;

public class PdfChunkDocument
{
    // Unique identifier for each chunk.
    [SimpleField(IsKey = true, IsFilterable = true)]
    public string Id { get; set; } = string.Empty;

    // Name of the original PDF file.
    [SimpleField(IsFilterable = true)]
    public string FileName { get; set; } = string.Empty;

    // Actual text extracted from the PDF.
    [SearchableField(IsFilterable = false)]
    public string Content { get; set; } = string.Empty;

    // Position of this chunk in the document.
    [SimpleField(IsFilterable = true, IsSortable = true)]
    public int ChunkNumber { get; set; }

    // Business that owns this document.
    [SimpleField(IsFilterable = true)]
    public string BusinessId { get; set; } = string.Empty;

    // Chatbot associated with this document.
    [SimpleField(IsFilterable = true)]
    public string ChatbotId { get; set; } = string.Empty;

    // Original document ID from SQL Server.
    [SimpleField(IsFilterable = true)]
    public string DocumentId { get; set; } = string.Empty;

    // Embedding vector containing 1536 numerical values.
    [VectorSearchField(
        VectorSearchDimensions = 1536,
        VectorSearchProfileName = "vector-profile-1797503088554")]
    public ReadOnlyMemory<float> ContentVector { get; set; }
}
