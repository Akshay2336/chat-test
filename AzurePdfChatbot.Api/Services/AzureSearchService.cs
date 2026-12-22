
using Azure;
using Azure.Search.Documents;
using Azure.Search.Documents.Models;
using AzurePdfChatbot.Api.Models;

namespace AzurePdfChatbot.Api.Services;

public class AzureSearchService
{
    private readonly SearchClient _searchClient;

    public AzureSearchService(IConfiguration configuration)
    {
        string endpoint =
            configuration["AzureSearch:Endpoint"]
            ?? throw new InvalidOperationException(
                "Azure AI Search endpoint is missing.");

        string indexName =
            configuration["AzureSearch:IndexName"]
            ?? throw new InvalidOperationException(
                "Azure AI Search index name is missing.");

        string adminKey =
            configuration["AzureSearch:AdminKey"]
            ?? throw new InvalidOperationException(
                "Azure AI Search admin key is missing.");

        AzureKeyCredential credential =
            new AzureKeyCredential(adminKey);

        _searchClient = new SearchClient(
            new Uri(endpoint),
            indexName,
            credential);
    }

    public async Task<long> GetDocumentCountAsync()
    {
        var response =
            await _searchClient.GetDocumentCountAsync();

        return response.Value;
    }

    public async Task<int> UploadDocumentsAsync(
        List<PdfChunkDocument> documents)
    {
        const int batchSize = 100;
        int uploadedCount = 0;

        for (int i = 0; i < documents.Count; i += batchSize)
        {
            List<PdfChunkDocument> batch =
                documents.Skip(i)
                    .Take(batchSize)
                    .ToList();

            IndexDocumentsBatch<PdfChunkDocument> uploadBatch =
                IndexDocumentsBatch.Upload(batch);

            var response =
                await _searchClient.IndexDocumentsAsync(uploadBatch);

            var failedDocuments =
                response.Value.Results
                    .Where(result => !result.Succeeded)
                    .ToList();

            if (failedDocuments.Count > 0)
            {
                throw new InvalidOperationException(
                    $"Failed to upload {failedDocuments.Count} documents. " +
                    $"First error: {failedDocuments[0].ErrorMessage}");
            }

            uploadedCount += batch.Count;
        }

        return uploadedCount;
    }

    // Delete all indexed chunks belonging to one uploaded PDF.
    public async Task<int> DeleteDocumentChunksAsync(
        Guid businessId,
        Guid chatbotId,
        Guid documentId)
    {
        if (businessId == Guid.Empty ||
            chatbotId == Guid.Empty ||
            documentId == Guid.Empty)
        {
            throw new ArgumentException(
                "BusinessId, ChatbotId, and DocumentId are required.");
        }

        // Search only for chunks belonging to this exact document.
        SearchOptions searchOptions = new()
        {
            Size = 1000,
            Filter =
                $"BusinessId eq '{businessId}' and " +
                $"ChatbotId eq '{chatbotId}' and " +
                $"DocumentId eq '{documentId}'"
        };

        // Retrieve matching chunks from Azure AI Search.
        SearchResults<SearchDocument> searchResponse =
            await _searchClient.SearchAsync<SearchDocument>(
                searchText: "*",
                options: searchOptions);

        List<string> documentKeys = new();

        // Collect the actual index key from every matching chunk.
        await foreach (SearchResult<SearchDocument> result
            in searchResponse.GetResultsAsync())
        {
            if (result.Document.TryGetValue(
                    "id", out object idValue) &&
                idValue != null)
            {
                documentKeys.Add(idValue.ToString()!);
            }
        }

        if (documentKeys.Count == 0)
        {
            return 0;
        }

        const int batchSize = 100;
        int deletedCount = 0;

        // Delete matching chunks in batches.
        for (int i = 0; i < documentKeys.Count; i += batchSize)
        {
            List<string> batchKeys = documentKeys
                .Skip(i)
                .Take(batchSize)
                .ToList();

            // Create a SearchDocument for each index key.
            List<SearchDocument> documentsToDelete =
                batchKeys.Select(key => new SearchDocument
                {
                    ["id"] = key
                }).ToList();

            // Delete using the actual Search index key field.
            IndexDocumentsBatch<SearchDocument> deleteBatch =
                IndexDocumentsBatch.Delete(documentsToDelete);

            var response =
                await _searchClient.IndexDocumentsAsync(deleteBatch);

            var failedDocuments =
                response.Value.Results
                    .Where(result => !result.Succeeded)
                    .ToList();

            if (failedDocuments.Count > 0)
            {
                throw new InvalidOperationException(
                    $"Failed to delete {failedDocuments.Count} Search chunks. " +
                    $"First error: {failedDocuments[0].ErrorMessage}");
            }

            deletedCount += batchKeys.Count;
        }

        return deletedCount;
    }

    public async Task<List<PdfChunkDocument>> SearchSimilarChunksAsync(
        ReadOnlyMemory<float> questionVector,
        Guid businessId,
        Guid chatbotId)
    {
        string businessIdValue = businessId.ToString();
        string chatbotIdValue = chatbotId.ToString();

        SearchOptions searchOptions = new()
        {
            Size = 5,
            Filter =
                $"BusinessId eq '{businessIdValue}' and " +
                $"ChatbotId eq '{chatbotIdValue}'"
        };

        VectorizedQuery vectorQuery =
            new VectorizedQuery(questionVector)
            {
                KNearestNeighborsCount = 5,
                Fields = { "contentVector" }
            };

        searchOptions.VectorSearch = new VectorSearchOptions
        {
            Queries = { vectorQuery }
        };

        SearchResults<SearchDocument> response =
            await _searchClient.SearchAsync<SearchDocument>(
                searchText: null,
                options: searchOptions);

        List<PdfChunkDocument> matchingChunks = new();

        await foreach (SearchResult<SearchDocument> result
            in response.GetResultsAsync())
        {
            SearchDocument document = result.Document;

            string content =
                document.TryGetValue("content", out object contentValue)
                    ? contentValue?.ToString() ?? string.Empty
                    : string.Empty;

            string fileName =
                document.TryGetValue("fileName", out object fileNameValue)
                    ? fileNameValue?.ToString() ?? string.Empty
                    : string.Empty;

            int chunkNumber =
                document.TryGetValue("chunkNumber", out object chunkValue)
                    ? Convert.ToInt32(chunkValue)
                    : 0;

            string id =
                document.TryGetValue("id", out object idValue)
                    ? idValue?.ToString() ?? string.Empty
                    : string.Empty;

            string resultBusinessId =
                document.TryGetValue("BusinessId", out object businessValue)
                    ? businessValue?.ToString() ?? string.Empty
                    : string.Empty;

            string resultChatbotId =
                document.TryGetValue("ChatbotId", out object chatbotValue)
                    ? chatbotValue?.ToString() ?? string.Empty
                    : string.Empty;

            string resultDocumentId =
                document.TryGetValue("DocumentId", out object documentValue)
                    ? documentValue?.ToString() ?? string.Empty
                    : string.Empty;

            matchingChunks.Add(new PdfChunkDocument
            {
                Id = id,
                FileName = fileName,
                ChunkNumber = chunkNumber,
                Content = content,
                BusinessId = resultBusinessId,
                ChatbotId = resultChatbotId,
                DocumentId = resultDocumentId
            });
        }

        return matchingChunks;
    }
}
