
using AzurePdfChatbot.Api.Data;
using AzurePdfChatbot.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AzurePdfChatbot.Api.Services;

public class DocumentManagementService
{
    private readonly ApplicationDbContext _context;
    private readonly BlobStorageService _blobStorageService;
    private readonly AzureSearchService _azureSearchService;

    public DocumentManagementService(
        ApplicationDbContext context,
        BlobStorageService blobStorageService,
        AzureSearchService azureSearchService)
    {
        _context = context;
        _blobStorageService = blobStorageService;
        _azureSearchService = azureSearchService;
    }

    // Upload a PDF and associate it with a chatbot.
    public async Task<DocumentUploadResponse?> UploadPdfAsync(
        Stream fileStream,
        string fileName,
        Guid businessId,
        Guid chatbotId,
        CancellationToken cancellationToken = default)
    {
        var chatbot = await _context.Chatbots
            .FirstOrDefaultAsync(
                chatbot =>
                    chatbot.ChatbotId == chatbotId &&
                    chatbot.BusinessId == businessId &&
                    chatbot.IsActive,
                cancellationToken);

        if (chatbot == null)
        {
            return null;
        }

        string blobName = await _blobStorageService.UploadPdfAsync(
            fileStream,
            fileName,
            businessId,
            chatbotId,
            cancellationToken);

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

        _context.Documents.Add(document);
        await _context.SaveChangesAsync(cancellationToken);

        return new DocumentUploadResponse
        {
            DocumentId = document.DocumentId,
            ChatbotId = document.ChatbotId,
            FileName = document.FileName,
            ProcessingStatus = document.ProcessingStatus,
            UploadedAt = document.UploadedAt
        };
    }

    public async Task<bool> UpdateProcessingStatusAsync(
        Guid businessId,
        Guid chatbotId,
        Guid documentId,
        string processingStatus,
        CancellationToken cancellationToken = default)
    {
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

        var document = await _context.Documents
            .FirstOrDefaultAsync(
                item =>
                    item.BusinessId == businessId &&
                    item.ChatbotId == chatbotId &&
                    item.DocumentId == documentId,
                cancellationToken);

        if (document == null)
        {
            return false;
        }

        document.ProcessingStatus = processingStatus;
        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<Document?> GetDocumentForProcessingAsync(
        Guid businessId,
        Guid chatbotId,
        Guid documentId,
        CancellationToken cancellationToken = default)
    {
        return await _context.Documents
            .FirstOrDefaultAsync(
                document =>
                    document.BusinessId == businessId &&
                    document.ChatbotId == chatbotId &&
                    document.DocumentId == documentId,
                cancellationToken);
    }

    public async Task<List<DocumentListResponse>> GetDocumentsAsync(
        Guid businessId,
        Guid chatbotId,
        CancellationToken cancellationToken = default)
    {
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

    // Delete one uploaded PDF and its indexed content.
    public async Task<bool> DeleteDocumentAsync(
        Guid businessId,
        Guid chatbotId,
        Guid documentId,
        CancellationToken cancellationToken = default)
    {
        // Find the document only within the authenticated business
        // and the specified chatbot.
        var document = await _context.Documents
            .FirstOrDefaultAsync(
                item =>
                    item.BusinessId == businessId &&
                    item.ChatbotId == chatbotId &&
                    item.DocumentId == documentId,
                cancellationToken);

        if (document == null)
        {
            return false;
        }

        // Do not delete a document while it is being indexed.
        if (document.ProcessingStatus == "Processing")
        {
            throw new InvalidOperationException(
                "This PDF is currently being processed. Try again later.");
        }

        // First delete the indexed chunks.
        // The three identifiers prevent deleting another PDF's chunks.
        await _azureSearchService.DeleteDocumentChunksAsync(
            businessId,
            chatbotId,
            documentId);

        // Next delete the original PDF from Blob Storage.
        await _blobStorageService.DeleteBlobAsync(
            document.BlobName,
            cancellationToken);

        // Finally delete the SQL document record.
        _context.Documents.Remove(document);

        await _context.SaveChangesAsync(cancellationToken);

        return true;
    }
}
