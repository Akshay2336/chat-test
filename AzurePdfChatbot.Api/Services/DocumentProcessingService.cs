
using AzurePdfChatbot.Api.Models;

namespace AzurePdfChatbot.Api.Services;

public class DocumentProcessingService
{
    private readonly DocumentManagementService _documentManagementService;
    private readonly PdfIndexingService _pdfIndexingService;

    public DocumentProcessingService(
        DocumentManagementService documentManagementService,
        PdfIndexingService pdfIndexingService)
    {
        _documentManagementService = documentManagementService;
        _pdfIndexingService = pdfIndexingService;
    }

    // Process an uploaded PDF and update its processing status.
    public async Task<int> ProcessDocumentAsync(
        Guid businessId,
        Guid chatbotId,
        Guid documentId,
        CancellationToken cancellationToken = default)
    {
        // Retrieve the document belonging to the correct business and chatbot.
        Document? document =
            await _documentManagementService.GetDocumentForProcessingAsync(
                businessId,
                chatbotId,
                documentId,
                cancellationToken);

        // Stop if the document does not exist.
        if (document == null)
        {
            throw new InvalidOperationException(
                "Document was not found for this business and chatbot.");
        }
        // Prevent processing a document that is already being processed
// or has already been successfully indexed.
if (document.ProcessingStatus == "Processing" ||
    document.ProcessingStatus == "Completed")
{
    throw new InvalidOperationException(
        "This document is already processing or has been processed.");
}

        try
        {
            // Mark the document as currently processing.
            await _documentManagementService.UpdateProcessingStatusAsync(
                businessId,
                chatbotId,
                documentId,
                "Processing",
                cancellationToken);

            // Extract PDF text, generate embeddings, and upload chunks
            // to the existing Azure AI Search index.
            int indexedChunks =
                await _pdfIndexingService.IndexUploadedDocumentAsync(
                    businessId,
                    chatbotId,
                    documentId,
                    document.BlobName,
                    document.FileName,
                    cancellationToken);

            // Mark the document as successfully processed.
            await _documentManagementService.UpdateProcessingStatusAsync(
                businessId,
                chatbotId,
                documentId,
                "Completed",
                cancellationToken);

            return indexedChunks;
        }
        catch
        {
            // Mark the document as failed if processing encounters an error.
            await _documentManagementService.UpdateProcessingStatusAsync(
                businessId,
                chatbotId,
                documentId,
                "Failed",
                CancellationToken.None);

            // Preserve the original error for the calling API.
            throw;
        }
    }
}
