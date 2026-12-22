
using AzurePdfChatbot.Api.Data;
using AzurePdfChatbot.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AzurePdfChatbot.Api.Services;

public class DocumentManagementService
{
    private readonly ApplicationDbContext _context;
    private readonly BlobStorageService _blobStorageService;

    public DocumentManagementService(
        ApplicationDbContext context,
        BlobStorageService blobStorageService)
    {
        _context = context;
        _blobStorageService = blobStorageService;
    }

    // Upload a PDF and associate it with a chatbot.
    public async Task<DocumentUploadResponse?> UploadPdfAsync(
        Stream fileStream,
        string fileName,
        Guid businessId,
        Guid chatbotId,
        CancellationToken cancellationToken = default)
    {
        // Verify that the chatbot belongs to this business
        // and is currently active.
        var chatbot = await _context.Chatbots
            .FirstOrDefaultAsync(
                chatbot =>
                    chatbot.ChatbotId == chatbotId &&
                    chatbot.BusinessId == businessId &&
                    chatbot.IsActive,
                cancellationToken);

        // Do not upload documents for an invalid or inactive chatbot.
        if (chatbot == null)
        {
            return null;
        }

        // Upload the PDF to the business/chatbot-specific Blob path.
        string blobName = await _blobStorageService.UploadPdfAsync(
            fileStream,
            fileName,
            businessId,
            chatbotId,
            cancellationToken);

        // Create the document metadata record.
        var document = new Document
        {
            DocumentId = Guid.NewGuid(),
            BusinessId = businessId,
            ChatbotId = chatbotId,
            FileName = Path.GetFileName(fileName),
            BlobName = blobName,
            SourceType = "PDF",
            ProcessingStatus = "Pending",
            UploadedAt = DateTime.UtcNow
        };

        // Save document metadata in Azure SQL Database.
        _context.Documents.Add(document);

        await _context.SaveChangesAsync(cancellationToken);

        // Return the upload result to the API caller.
        return new DocumentUploadResponse
        {
            DocumentId = document.DocumentId,
            ChatbotId = document.ChatbotId,
            FileName = document.FileName,
            ProcessingStatus = document.ProcessingStatus,
            UploadedAt = document.UploadedAt
        };
    }

    // Update the processing status of a specific document.
    public async Task<bool> UpdateProcessingStatusAsync(
        Guid businessId,
        Guid chatbotId,
        Guid documentId,
        string processingStatus,
        CancellationToken cancellationToken = default)
    {
        // Only allow statuses supported by the SQL CHECK constraint.
        string[] allowedStatuses =
        {
            "Pending",
            "Processing",
            "Completed",
            "Failed"
        };

        if (!allowedStatuses.Contains(processingStatus))
        {
            throw new ArgumentException(
                "Invalid document processing status.",
                nameof(processingStatus));
        }

        // Find the document using all three identifiers.
        var document = await _context.Documents
            .FirstOrDefaultAsync(
                item =>
                    item.BusinessId == businessId &&
                    item.ChatbotId == chatbotId &&
                    item.DocumentId == documentId,
                cancellationToken);

        // Return false if the document does not exist
        // under the supplied business and chatbot.
        if (document == null)
        {
            return false;
        }

        // Update the processing status.
        document.ProcessingStatus = processingStatus;

        // Save the status change in SQL Server.
        await _context.SaveChangesAsync(cancellationToken);

        return true;
    }
    

    // Retrieve a document using its business, chatbot, and document IDs.
// This ensures that processing only accesses the correct business's document.
public async Task<Document?> GetDocumentForProcessingAsync(
    Guid businessId,
    Guid chatbotId,
    Guid documentId,
    CancellationToken cancellationToken = default)
{
    // Find the exact document belonging to this business and chatbot.
    return await _context.Documents
        .FirstOrDefaultAsync(
            document =>
                document.BusinessId == businessId &&
                document.ChatbotId == chatbotId &&
                document.DocumentId == documentId,
            cancellationToken);
}

    // Get all documents belonging to a specific business and chatbot.
    public async Task<List<DocumentListResponse>> GetDocumentsAsync(
        Guid businessId,
        Guid chatbotId,
        CancellationToken cancellationToken = default)
    {
        // Retrieve documents matching both business and chatbot IDs.
        // This prevents cross-business document access.
        return await _context.Documents
            .Where(document =>
                document.BusinessId == businessId &&
                document.ChatbotId == chatbotId)
            .OrderByDescending(document => document.UploadedAt)
            .Select(document => new DocumentListResponse
            {
                DocumentId = document.DocumentId,
                ChatbotId = document.ChatbotId,
                FileName = document.FileName,
                SourceType = document.SourceType,
                ProcessingStatus = document.ProcessingStatus,
                UploadedAt = document.UploadedAt
            })
            .ToListAsync(cancellationToken);
    }
}
