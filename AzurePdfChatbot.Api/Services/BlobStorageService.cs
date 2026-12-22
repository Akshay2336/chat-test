
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;

namespace AzurePdfChatbot.Api.Services;

public class BlobStorageService
{
    private readonly BlobServiceClient _blobServiceClient;
    private readonly string _containerName;
    private readonly string _fileName;

    // Read Blob Storage configuration and create the Azure client.
    public BlobStorageService(IConfiguration configuration)
    {
        string connectionString =
            configuration["AzureBlob:ConnectionString"]
            ?? throw new InvalidOperationException(
                "Blob Storage connection string is missing.");

        _containerName =
            configuration["AzureBlob:ContainerName"]
            ?? throw new InvalidOperationException(
                "Blob container name is missing.");

        _fileName =
            configuration["AzureBlob:FileName"]
            ?? throw new InvalidOperationException(
                "PDF file name is missing.");

        // Create a client to communicate with Azure Blob Storage.
        _blobServiceClient = new BlobServiceClient(connectionString);
    }

    // Download the configured PDF from the existing Blob container.
    public async Task<Stream> DownloadPdfAsync(
        CancellationToken cancellationToken = default)
    {
        BlobContainerClient containerClient =
            _blobServiceClient.GetBlobContainerClient(_containerName);

        BlobClient blobClient =
            containerClient.GetBlobClient(_fileName);

        var response = await blobClient.DownloadContentAsync(
            cancellationToken);

        return response.Value.Content.ToStream();
    }

    // Download a specific uploaded PDF using its SQL BlobName.
    public async Task<Stream> DownloadBlobAsync(
        string blobName,
        CancellationToken cancellationToken = default)
    {
        // Validate the Blob name.
        if (string.IsNullOrWhiteSpace(blobName))
        {
            throw new ArgumentException(
                "Blob name cannot be empty.",
                nameof(blobName));
        }

        // Get the existing Blob container.
        BlobContainerClient containerClient =
            _blobServiceClient.GetBlobContainerClient(_containerName);

        // Get the exact uploaded PDF using its Blob name.
        BlobClient blobClient =
            containerClient.GetBlobClient(blobName);

        // Download the PDF as a stream.
        var response = await blobClient.DownloadStreamingAsync(
            cancellationToken: cancellationToken);

        // Return the downloaded content stream.
        return response.Value.Content;
    }

    // Upload a PDF file for a specific business and chatbot.
    public async Task<string> UploadPdfAsync(
        Stream fileStream,
        string originalFileName,
        Guid businessId,
        Guid chatbotId,
        CancellationToken cancellationToken = default)
    {
        BlobContainerClient containerClient =
            _blobServiceClient.GetBlobContainerClient(_containerName);

        await containerClient.CreateIfNotExistsAsync(
            cancellationToken: cancellationToken);

        string safeFileName = Path.GetFileName(
            originalFileName.Replace('\\', '/'));

        string blobName =
            $"{businessId}/{chatbotId}/{Guid.NewGuid()}_{safeFileName}";

        BlobClient blobClient =
            containerClient.GetBlobClient(blobName);

        var uploadOptions = new BlobUploadOptions
        {
            HttpHeaders = new BlobHttpHeaders
            {
                ContentType = "application/pdf"
            }
        };

        await blobClient.UploadAsync(
            fileStream,
            uploadOptions,
            cancellationToken);

        return blobName;
    }
}
