
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;

namespace AzurePdfChatbot.Api.Services;

public class BlobStorageService
{
    private readonly BlobServiceClient _blobServiceClient;
    private readonly string _containerName;
    private readonly string _fileName;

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

        _blobServiceClient = new BlobServiceClient(connectionString);
    }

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

    public async Task<Stream> DownloadBlobAsync(
        string blobName,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(blobName))
        {
            throw new ArgumentException(
                "Blob name cannot be empty.",
                nameof(blobName));
        }

        BlobContainerClient containerClient =
            _blobServiceClient.GetBlobContainerClient(_containerName);

        BlobClient blobClient =
            containerClient.GetBlobClient(blobName);

        var response = await blobClient.DownloadStreamingAsync(
            cancellationToken: cancellationToken);

        return response.Value.Content;
    }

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

    // Delete one uploaded PDF using its exact Blob Storage name.
    public async Task<bool> DeleteBlobAsync(
        string blobName,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(blobName))
        {
            throw new ArgumentException(
                "Blob name cannot be empty.",
                nameof(blobName));
        }

        BlobContainerClient containerClient =
            _blobServiceClient.GetBlobContainerClient(_containerName);

        BlobClient blobClient =
            containerClient.GetBlobClient(blobName);

        // Include snapshots so they do not prevent blob deletion.
        var response = await blobClient.DeleteIfExistsAsync(
            DeleteSnapshotsOption.IncludeSnapshots,
            cancellationToken: cancellationToken);

        return response.Value;
    }
}
