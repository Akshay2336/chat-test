
using AzurePdfChatbot.Api.Models;

namespace AzurePdfChatbot.Api.Services;

public class PdfIndexingService
{
    private readonly BlobStorageService _blobStorageService;
    private readonly PdfExtractionService _pdfExtractionService;
    private readonly TextChunkingService _textChunkingService;
    private readonly EmbeddingService _embeddingService;
    private readonly AzureSearchService _azureSearchService;
    private readonly IConfiguration _configuration;
    private readonly ILogger<PdfIndexingService> _logger;

    // Prevent simultaneous indexing requests in this application instance.
    private readonly SemaphoreSlim _indexingLock = new(1, 1);

    public PdfIndexingService(
        BlobStorageService blobStorageService,
        PdfExtractionService pdfExtractionService,
        TextChunkingService textChunkingService,
        EmbeddingService embeddingService,
        AzureSearchService azureSearchService,
        IConfiguration configuration,
        ILogger<PdfIndexingService> logger)
    {
        _blobStorageService = blobStorageService;
        _pdfExtractionService = pdfExtractionService;
        _textChunkingService = textChunkingService;
        _embeddingService = embeddingService;
        _azureSearchService = azureSearchService;
        _configuration = configuration;
        _logger = logger;
    }

    // Download, process, embed, and index the configured PDF.
    // This existing method is preserved for the original indexing workflow.
    public async Task<int> IndexPdfAsync(
        CancellationToken cancellationToken = default)
    {
        await _indexingLock.WaitAsync(cancellationToken);

        try
        {
            // Prevent indexing when documents already exist.
            long existingDocuments =
                await _azureSearchService.GetDocumentCountAsync();

            if (existingDocuments > 0)
            {
                throw new InvalidOperationException(
                    "The Search index already contains documents. " +
                    "Indexing has been stopped.");
            }

            string fileName =
                _configuration["AzureBlob:FileName"]
                ?? throw new InvalidOperationException(
                    "PDF filename is missing.");

            _logger.LogInformation(
                "Starting PDF indexing for {FileName}", fileName);

            // Download the PDF.
            using Stream pdfStream =
                await _blobStorageService.DownloadPdfAsync(
                    cancellationToken);

            // Extract text from the PDF.
            string extractedText =
                _pdfExtractionService.ExtractText(pdfStream);

            // Divide the extracted text into chunks.
            List<string> chunks =
                _textChunkingService.CreateChunks(extractedText);

            if (chunks.Count == 0)
            {
                throw new InvalidOperationException(
                    "No text chunks were generated.");
            }

            _logger.LogInformation(
                "PDF extracted successfully. Total chunks: {Count}",
                chunks.Count);

            List<PdfChunkDocument> documents = new();

            // Generate an embedding for every chunk.
            for (int i = 0; i < chunks.Count; i++)
            {
                cancellationToken.ThrowIfCancellationRequested();

                ReadOnlyMemory<float> vector =
                    await _embeddingService.GenerateEmbeddingAsync(
                        chunks[i]);

                PdfChunkDocument document = new()
                {
                    Id = $"chunk-{i + 1:D4}",
                    FileName = fileName,
                    Content = chunks[i],
                    ChunkNumber = i + 1,
                    ContentVector = vector
                };

                documents.Add(document);

                // Log progress after every 50 chunks and at completion.
                if ((i + 1) % 50 == 0 || i + 1 == chunks.Count)
                {
                    _logger.LogInformation(
                        "Embedding progress: {Completed}/{Total} chunks",
                        i + 1,
                        chunks.Count);
                }
            }

            _logger.LogInformation(
                "All embeddings generated. Starting Search upload.");

            // Upload documents to Azure AI Search.
            int uploadedCount =
                await _azureSearchService.UploadDocumentsAsync(
                    documents);

            _logger.LogInformation(
                "PDF indexing completed. Uploaded {Count} documents.",
                uploadedCount);

            return uploadedCount;
        }
        finally
        {
            // Always release the indexing lock.
            _indexingLock.Release();
        }
    }

    // Process and index one uploaded PDF for a specific chatbot.
    public async Task<int> IndexUploadedDocumentAsync(
        Guid businessId,
        Guid chatbotId,
        Guid documentId,
        string blobName,
        string fileName,
        CancellationToken cancellationToken = default)
    {
        // Prevent simultaneous indexing requests in this application instance.
        await _indexingLock.WaitAsync(cancellationToken);

        try
        {
            // Validate the supplied document information.
            if (businessId == Guid.Empty ||
                chatbotId == Guid.Empty ||
                documentId == Guid.Empty)
            {
                throw new ArgumentException(
                    "BusinessId, ChatbotId, and DocumentId are required.");
            }

            if (string.IsNullOrWhiteSpace(blobName))
            {
                throw new ArgumentException(
                    "Blob name is required.",
                    nameof(blobName));
            }

            if (string.IsNullOrWhiteSpace(fileName))
            {
                throw new ArgumentException(
                    "File name is required.",
                    nameof(fileName));
            }

            _logger.LogInformation(
                "Starting document indexing. DocumentId: {DocumentId}",
                documentId);

            // Download this specific PDF from Blob Storage.
            using Stream pdfStream =
                await _blobStorageService.DownloadBlobAsync(
                    blobName,
                    cancellationToken);

            // Extract text from the PDF.
            string extractedText =
                _pdfExtractionService.ExtractText(pdfStream);

            if (string.IsNullOrWhiteSpace(extractedText))
            {
                throw new InvalidOperationException(
                    "No readable text was extracted from the PDF.");
            }

            // Divide the extracted text into chunks.
            List<string> chunks =
                _textChunkingService.CreateChunks(extractedText);

            if (chunks.Count == 0)
            {
                throw new InvalidOperationException(
                    "No text chunks were generated.");
            }

            _logger.LogInformation(
                "Document extracted successfully. Total chunks: {Count}",
                chunks.Count);

            List<PdfChunkDocument> documents = new();

            // Generate embeddings and attach tenant metadata to every chunk.
            for (int i = 0; i < chunks.Count; i++)
            {
                cancellationToken.ThrowIfCancellationRequested();

                ReadOnlyMemory<float> vector =
                    await _embeddingService.GenerateEmbeddingAsync(
                        chunks[i]);

                PdfChunkDocument document = new()
                {
                    // Use DocumentId to ensure chunk IDs are unique
                    // across different uploaded PDFs.
                    Id = $"{documentId:N}-{i + 1:D4}",

                    FileName = fileName,
                    Content = chunks[i],
                    ChunkNumber = i + 1,

                    // Tenant and document metadata.
                    BusinessId = businessId.ToString(),
                    ChatbotId = chatbotId.ToString(),
                    DocumentId = documentId.ToString(),

                    ContentVector = vector
                };

                documents.Add(document);

                // Log progress after every 50 chunks and at completion.
                if ((i + 1) % 50 == 0 || i + 1 == chunks.Count)
                {
                    _logger.LogInformation(
                        "Document embedding progress: {Completed}/{Total}",
                        i + 1,
                        chunks.Count);
                }
            }

            _logger.LogInformation(
                "All embeddings generated. Uploading document chunks.");

            // Upload the new document chunks to Azure AI Search.
            int uploadedCount =
                await _azureSearchService.UploadDocumentsAsync(
                    documents);

            _logger.LogInformation(
                "Document indexing completed. DocumentId: {DocumentId}, " +
                "Uploaded chunks: {Count}",
                documentId,
                uploadedCount);

            return uploadedCount;
        }
        finally
        {
            // Always release the indexing lock.
            _indexingLock.Release();
        }
    }
}
