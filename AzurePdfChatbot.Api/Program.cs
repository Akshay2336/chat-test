using AzurePdfChatbot.Api.Data;
using AzurePdfChatbot.Api.Models;
using AzurePdfChatbot.Api.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;

var builder = WebApplication.CreateBuilder(args);

// Configure JWT authentication and token validation.
var jwtKey = builder.Configuration["Jwt:Key"];

if (string.IsNullOrWhiteSpace(jwtKey))
{
    throw new InvalidOperationException(
        "JWT signing key is missing from configuration.");
}

var jwtKeyBytes = Convert.FromBase64String(jwtKey);

if (jwtKeyBytes.Length < 32)
{
    throw new InvalidOperationException(
        "JWT signing key must contain at least 32 bytes.");
}

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],

            ValidateAudience = true,
            ValidAudience = builder.Configuration["Jwt:Audience"],

            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,

            IssuerSigningKey = new SymmetricSecurityKey(jwtKeyBytes),

            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });

// Enable authorization policies.
builder.Services.AddAuthorization();

// Configure CORS for the embeddable chatbot.
//
// Customer websites can have different domains, so the browser must
// be allowed to send requests to this API from different origins.
//
// The /api/chat/ask endpoint separately validates whether the
// requesting website is registered for the requested chatbot.
//
// Do not enable AllowCredentials when allowing any origin.
builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactFrontend", policy =>
    {
        policy
            .AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// Register Entity Framework Core.
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection")));

// Register application services.
builder.Services.AddScoped<BusinessRegistrationService>();
builder.Services.AddScoped<AuthenticationService>();
builder.Services.AddScoped<ChatbotManagementService>();
builder.Services.AddScoped<DocumentManagementService>();
builder.Services.AddScoped<DocumentProcessingService>();

// Register ASP.NET Core password hashing service.
builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();

// Register Azure and PDF processing services.
builder.Services.AddSingleton<BlobStorageService>();
builder.Services.AddSingleton<PdfExtractionService>();
builder.Services.AddSingleton<TextChunkingService>();
builder.Services.AddSingleton<EmbeddingService>();
builder.Services.AddSingleton<AzureSearchService>();
builder.Services.AddSingleton<PdfIndexingService>();
builder.Services.AddSingleton<ChatService>();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// Apply CORS before authentication and authorization.
app.UseCors("ReactFrontend");

app.UseAuthentication();
app.UseAuthorization();

// Render provides HTTPS externally and forwards requests to the container
// over HTTP. Do not force HTTPS redirection inside this container.

app.UseDefaultFiles();
app.UseStaticFiles();

// API welcome endpoint.
app.MapGet("/api", () =>
{
    return Results.Ok(new
    {
        message = "Welcome to Azure PDF Chatbot API",
        health = "/health"
    });
});

// Health check endpoint for Render.
app.MapGet("/health", () =>
{
    return Results.Ok(new
    {
        status = "Healthy",
        message = "Azure PDF Chatbot API is running."
    });
});

// Business registration endpoint.
app.MapPost(
    "/api/auth/register",
    async (
        RegisterBusinessRequest request,
        BusinessRegistrationService registrationService,
        ILogger<Program> logger) =>
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.BusinessName) ||
                string.IsNullOrWhiteSpace(request.FullName) ||
                string.IsNullOrWhiteSpace(request.Email) ||
                string.IsNullOrWhiteSpace(request.Password))
            {
                return Results.BadRequest(new
                {
                    message = "All registration fields are required."
                });
            }

            if (!new EmailAddressAttribute().IsValid(request.Email))
            {
                return Results.BadRequest(new
                {
                    message = "Please enter a valid email address."
                });
            }

            if (request.Password.Length < 8)
            {
                return Results.BadRequest(new
                {
                    message = "Password must contain at least 8 characters."
                });
            }

            var result = await registrationService.RegisterAsync(request);

            if (!result.Success)
            {
                return Results.Conflict(new
                {
                    message = result.Message
                });
            }

            return Results.Ok(new
            {
                status = "Success",
                message = result.Message
            });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Business registration failed.");

            return Results.Problem(
                detail: "An error occurred during registration.",
                statusCode: 500);
        }
    });

// Business owner login endpoint.
app.MapPost(
    "/api/auth/login",
    async (
        LoginRequest request,
        AuthenticationService authenticationService,
        ILogger<Program> logger) =>
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Email) ||
                string.IsNullOrWhiteSpace(request.Password))
            {
                return Results.BadRequest(new
                {
                    message = "Email and password are required."
                });
            }

            if (!new EmailAddressAttribute().IsValid(request.Email))
            {
                return Results.BadRequest(new
                {
                    message = "Please enter a valid email address."
                });
            }

            if (request.Password.Length < 8)
            {
                return Results.BadRequest(new
                {
                    message = "Password must contain at least 8 characters."
                });
            }

            LoginResponse? response =
                await authenticationService.LoginAsync(request);

            if (response == null)
            {
                return Results.Unauthorized();
            }

            return Results.Ok(response);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "User login failed.");

            return Results.Problem(
                detail: "An error occurred during login.",
                statusCode: 500);
        }
    });

// Protected endpoint to retrieve authenticated user information.
app.MapGet(
    "/api/auth/me",
    (HttpContext httpContext) =>
    {
        var userId = httpContext.User.FindFirst(
            ClaimTypes.NameIdentifier)?.Value;

        var businessId = httpContext.User.FindFirst(
            "businessId")?.Value;

        var fullName = httpContext.User.FindFirst(
            ClaimTypes.Name)?.Value;

        var email = httpContext.User.FindFirst(
            ClaimTypes.Email)?.Value;

        var role = httpContext.User.FindFirst(
            ClaimTypes.Role)?.Value;

        return Results.Ok(new
        {
            userId,
            businessId,
            fullName,
            email,
            role
        });
    })
    .RequireAuthorization();

// Create a chatbot for the authenticated business.
app.MapPost(
    "/api/chatbots",
    async (
        CreateChatbotRequest request,
        HttpContext httpContext,
        ChatbotManagementService chatbotService) =>
    {
        var businessIdValue = httpContext.User
            .FindFirst("businessId")?.Value;

        var userIdValue = httpContext.User
            .FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (!Guid.TryParse(businessIdValue, out Guid businessId) ||
            !Guid.TryParse(userIdValue, out Guid userId))
        {
            return Results.Unauthorized();
        }

        if (string.IsNullOrWhiteSpace(request.ChatbotName))
        {
            return Results.BadRequest(new
            {
                message = "Chatbot name is required."
            });
        }

        var response = await chatbotService.CreateChatbotAsync(
            request,
            businessId,
            userId);

        return Results.Created(
            $"/api/chatbots/{response.ChatbotId}",
            response);
    })
    .RequireAuthorization();

// Get all chatbots belonging to the authenticated business.
app.MapGet(
    "/api/chatbots",
    async (
        HttpContext httpContext,
        ChatbotManagementService chatbotService) =>
    {
        var businessIdValue = httpContext.User
            .FindFirst("businessId")?.Value;

        if (!Guid.TryParse(businessIdValue, out Guid businessId))
        {
            return Results.Unauthorized();
        }

        var chatbots = await chatbotService.GetChatbotsAsync(businessId);

        return Results.Ok(chatbots);
    })
    .RequireAuthorization();

// Get a single chatbot belonging to the authenticated business.
app.MapGet(
    "/api/chatbots/{chatbotId:guid}",
    async (
        Guid chatbotId,
        HttpContext httpContext,
        ChatbotManagementService chatbotService) =>
    {
        var businessIdValue = httpContext.User
            .FindFirst("businessId")?.Value;

        if (!Guid.TryParse(businessIdValue, out Guid businessId))
        {
            return Results.Unauthorized();
        }

        var chatbot = await chatbotService.GetChatbotByIdAsync(
            chatbotId,
            businessId);

        if (chatbot == null)
        {
            return Results.NotFound(new
            {
                message = "Chatbot not found."
            });
        }

        return Results.Ok(chatbot);
    })
    .RequireAuthorization();

// Update a chatbot belonging to the authenticated business.
app.MapPut(
    "/api/chatbots/{chatbotId:guid}",
    async (
        Guid chatbotId,
        UpdateChatbotRequest request,
        HttpContext httpContext,
        ChatbotManagementService chatbotService) =>
    {
        var businessIdValue = httpContext.User
            .FindFirst("businessId")?.Value;

        if (!Guid.TryParse(businessIdValue, out Guid businessId))
        {
            return Results.Unauthorized();
        }

        if (string.IsNullOrWhiteSpace(request.ChatbotName))
        {
            return Results.BadRequest(new
            {
                message = "Chatbot name is required."
            });
        }

        var updatedChatbot = await chatbotService.UpdateChatbotAsync(
            chatbotId,
            businessId,
            request);

        if (updatedChatbot == null)
        {
            return Results.NotFound(new
            {
                message = "Chatbot not found."
            });
        }

        return Results.Ok(updatedChatbot);
    })
    .RequireAuthorization();

// Deactivate a chatbot belonging to the authenticated business.
app.MapPost(
    "/api/chatbots/{chatbotId:guid}/deactivate",
    async (
        Guid chatbotId,
        HttpContext httpContext,
        ChatbotManagementService chatbotService) =>
    {
        var businessIdValue = httpContext.User
            .FindFirst("businessId")?.Value;

        if (!Guid.TryParse(businessIdValue, out Guid businessId))
        {
            return Results.Unauthorized();
        }

        var deactivated = await chatbotService.DeactivateChatbotAsync(
            chatbotId,
            businessId);

        if (!deactivated)
        {
            return Results.NotFound(new
            {
                message = "Chatbot not found."
            });
        }

        return Results.Ok(new
        {
            status = "Success",
            message = "Chatbot deactivated successfully.",
            chatbotId,
            isActive = false
        });
    })
    .RequireAuthorization();

// Permanently delete a chatbot and all its associated resources.
app.MapDelete(
    "/api/chatbots/{chatbotId:guid}",
    async (
        Guid chatbotId,
        HttpContext httpContext,
        ChatbotManagementService chatbotService,
        ILogger<Program> logger,
        CancellationToken cancellationToken) =>
    {
        try
        {
            // Get the authenticated business ID from the JWT token.
            var businessIdValue = httpContext.User
                .FindFirst("businessId")?.Value;

            if (!Guid.TryParse(businessIdValue, out Guid businessId))
            {
                return Results.Unauthorized();
            }

            // Validate the chatbot ID.
            if (chatbotId == Guid.Empty)
            {
                return Results.BadRequest(new
                {
                    message = "A valid chatbot ID is required."
                });
            }

            // Delete the chatbot and its associated resources.
            bool deleted = await chatbotService.DeleteChatbotAsync(
                chatbotId,
                businessId,
                cancellationToken);

            if (!deleted)
            {
                return Results.NotFound(new
                {
                    message = "Chatbot not found."
                });
            }

            return Results.Ok(new
            {
                status = "Success",
                message = "Chatbot and its associated resources deleted successfully.",
                chatbotId
            });
        }
        catch (InvalidOperationException ex)
        {
            // Deletion is blocked if a PDF is currently being processed.
            logger.LogWarning(
                ex,
                "Chatbot deletion request was rejected.");

            return Results.Conflict(new
            {
                message = ex.Message
            });
        }
        catch (Exception ex)
        {
            logger.LogError(
                ex,
                "Chatbot deletion failed for chatbot {ChatbotId}.",
                chatbotId);

            return Results.Problem(
                detail: "An error occurred while deleting the chatbot and its associated resources.",
                statusCode: 500);
        }
    })
    .RequireAuthorization();

// Upload a PDF document for a specific chatbot.
app.MapPost(
    "/api/chatbots/{chatbotId:guid}/documents",
    async (
        Guid chatbotId,
        IFormFile file,
        HttpContext httpContext,
        DocumentManagementService documentService,
        ILogger<Program> logger,
        CancellationToken cancellationToken) =>
    {
        try
        {
            var businessIdValue = httpContext.User
                .FindFirst("businessId")?.Value;

            if (!Guid.TryParse(businessIdValue, out Guid businessId))
            {
                return Results.Unauthorized();
            }

            if (file == null || file.Length == 0)
            {
                return Results.BadRequest(new
                {
                    message = "Please select a PDF file to upload."
                });
            }

            const long maxFileSize = 10 * 1024 * 1024;

            if (file.Length > maxFileSize)
            {
                return Results.BadRequest(new
                {
                    message = "The PDF file must not exceed 10 MB."
                });
            }

            if (!string.Equals(
                Path.GetExtension(file.FileName),
                ".pdf",
                StringComparison.OrdinalIgnoreCase))
            {
                return Results.BadRequest(new
                {
                    message = "Only PDF files are allowed."
                });
            }

            if (!string.Equals(
                file.ContentType,
                "application/pdf",
                StringComparison.OrdinalIgnoreCase))
            {
                return Results.BadRequest(new
                {
                    message = "The uploaded file must have PDF content type."
                });
            }

            await using Stream fileStream = file.OpenReadStream();

            var response = await documentService.UploadPdfAsync(
                fileStream,
                file.FileName,
                businessId,
                chatbotId,
                cancellationToken);

            if (response == null)
            {
                return Results.NotFound(new
                {
                    message = "Active chatbot not found."
                });
            }

            return Results.Created(
                $"/api/chatbots/{chatbotId}/documents/{response.DocumentId}",
                response);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "PDF document upload failed.");

            return Results.Problem(
                detail: "An error occurred while uploading the PDF.",
                statusCode: 500);
        }
    })
    .RequireAuthorization()
    .DisableAntiforgery();

// Get all documents uploaded to a specific chatbot.
app.MapGet(
    "/api/chatbots/{chatbotId:guid}/documents",
    async (
        Guid chatbotId,
        HttpContext httpContext,
        DocumentManagementService documentService,
        CancellationToken cancellationToken) =>
    {
        var businessIdValue = httpContext.User
            .FindFirst("businessId")?.Value;

        if (!Guid.TryParse(businessIdValue, out Guid businessId))
        {
            return Results.Unauthorized();
        }

        var documents = await documentService.GetDocumentsAsync(
            businessId,
            chatbotId,
            cancellationToken);

        return Results.Ok(documents);
    })
    .RequireAuthorization();

// Delete one uploaded PDF and its indexed content.
app.MapDelete(
    "/api/chatbots/{chatbotId:guid}/documents/{documentId:guid}",
    async (
        Guid chatbotId,
        Guid documentId,
        HttpContext httpContext,
        DocumentManagementService documentService,
        ILogger<Program> logger,
        CancellationToken cancellationToken) =>
    {
        try
        {
            var businessIdValue = httpContext.User
                .FindFirst("businessId")?.Value;

            if (!Guid.TryParse(businessIdValue, out Guid businessId))
            {
                return Results.Unauthorized();
            }

            if (chatbotId == Guid.Empty ||
                documentId == Guid.Empty)
            {
                return Results.BadRequest(new
                {
                    message = "Valid chatbot and document IDs are required."
                });
            }

            bool deleted = await documentService.DeleteDocumentAsync(
                businessId,
                chatbotId,
                documentId,
                cancellationToken);

            if (!deleted)
            {
                return Results.NotFound(new
                {
                    message = "Document not found for this chatbot."
                });
            }

            return Results.Ok(new
            {
                status = "Success",
                message = "PDF and its indexed content deleted successfully.",
                chatbotId,
                documentId
            });
        }
        catch (InvalidOperationException ex)
        {
            logger.LogWarning(
                ex,
                "PDF deletion request was rejected.");

            return Results.Conflict(new
            {
                message = ex.Message
            });
        }
        catch (Exception ex)
        {
            logger.LogError(
                ex,
                "PDF deletion failed for document {DocumentId}.",
                documentId);

            return Results.Problem(
                detail: "An error occurred while deleting the PDF.",
                statusCode: 500);
        }
    })
    .RequireAuthorization();

// Process an uploaded PDF and index its content in Azure AI Search.
app.MapPost(
    "/api/chatbots/{chatbotId:guid}/documents/{documentId:guid}/process",
    async (
        Guid chatbotId,
        Guid documentId,
        HttpContext httpContext,
        DocumentProcessingService processingService,
        ILogger<Program> logger,
        CancellationToken cancellationToken) =>
    {
        try
        {
            var businessIdValue = httpContext.User
                .FindFirst("businessId")?.Value;

            if (!Guid.TryParse(businessIdValue, out Guid businessId))
            {
                return Results.Unauthorized();
            }

            if (documentId == Guid.Empty)
            {
                return Results.BadRequest(new
                {
                    message = "A valid document ID is required."
                });
            }

            int indexedChunks =
                await processingService.ProcessDocumentAsync(
                    businessId,
                    chatbotId,
                    documentId,
                    cancellationToken);

            return Results.Ok(new
            {
                status = "Success",
                message = "Document processed and indexed successfully.",
                documentId,
                chatbotId,
                indexedChunks
            });
        }
        catch (InvalidOperationException ex)
        {
            logger.LogWarning(
                ex,
                "Document processing request was rejected.");

            return Results.Conflict(new
            {
                message = ex.Message
            });
        }
        catch (Exception ex)
        {
            logger.LogError(
                ex,
                "Document processing failed for {DocumentId}.",
                documentId);

            return Results.Problem(
                detail: "An error occurred while processing the document.",
                statusCode: 500);
        }
    })
    .RequireAuthorization();

// Test connection to Azure SQL Database.
app.MapGet(
    "/api/database/test",
    async (ApplicationDbContext dbContext) =>
    {
        try
        {
            await dbContext.Database.OpenConnectionAsync();
            await dbContext.Database.CloseConnectionAsync();

            return Results.Ok(new
            {
                status = "Success",
                message = "Connected to Azure SQL Database successfully."
            });
        }
        catch (Exception ex)
        {
            return Results.Problem(
                detail: ex.Message,
                statusCode: 500);
        }
    });

// Verify EF Core can read all six existing SQL tables.
app.MapGet(
    "/api/database/test-tables",
    async (ApplicationDbContext dbContext) =>
    {
        try
        {
            var result = new
            {
                Businesses = await dbContext.Businesses.CountAsync(),
                Users = await dbContext.Users.CountAsync(),
                Chatbots = await dbContext.Chatbots.CountAsync(),
                Documents = await dbContext.Documents.CountAsync(),
                ChatbotUsage = await dbContext.ChatbotUsage.CountAsync(),
                ChatbotDomains = await dbContext.ChatbotDomains.CountAsync()
            };

            return Results.Ok(new
            {
                status = "Success",
                message = "EF Core can access all six database tables.",
                tables = result
            });
        }
        catch (Exception ex)
        {
            return Results.Problem(
                detail: ex.Message,
                statusCode: 500);
        }
    });

// Test downloading the PDF from Blob Storage.
app.MapGet(
    "/api/pdf/test-download",
    async (BlobStorageService blobStorageService) =>
    {
        try
        {
            using Stream pdfStream =
                await blobStorageService.DownloadPdfAsync();

            return Results.Ok(new
            {
                status = "Success",
                message = "PDF downloaded successfully.",
                contentLength = pdfStream.Length
            });
        }
        catch (Exception ex)
        {
            return Results.Problem(
                detail: ex.Message,
                statusCode: 500);
        }
    });

// Test extracting text from the PDF.
app.MapGet(
    "/api/pdf/test-extraction",
    async (
        BlobStorageService blobStorageService,
        PdfExtractionService pdfExtractionService) =>
    {
        try
        {
            using Stream pdfStream =
                await blobStorageService.DownloadPdfAsync();

            string extractedText =
                pdfExtractionService.ExtractText(pdfStream);

            return Results.Ok(new
            {
                status = "Success",
                message = "PDF text extracted successfully.",
                totalCharacters = extractedText.Length,
                preview = extractedText.Length > 500
                    ? extractedText[..500]
                    : extractedText
            });
        }
        catch (Exception ex)
        {
            return Results.Problem(
                detail: ex.Message,
                statusCode: 500);
        }
    });

// Test dividing the PDF text into chunks.
app.MapGet(
    "/api/pdf/test-chunking",
    async (
        BlobStorageService blobStorageService,
        PdfExtractionService pdfExtractionService,
        TextChunkingService textChunkingService) =>
    {
        try
        {
            using Stream pdfStream =
                await blobStorageService.DownloadPdfAsync();

            string extractedText =
                pdfExtractionService.ExtractText(pdfStream);

            List<string> chunks =
                textChunkingService.CreateChunks(extractedText);

            return Results.Ok(new
            {
                status = "Success",
                message = "PDF text chunked successfully.",
                totalCharacters = extractedText.Length,
                totalChunks = chunks.Count,
                chunkSize = 1800,
                overlapSize = 200,
                firstChunkPreview = chunks.Count > 0
                    ? chunks[0][..Math.Min(500, chunks[0].Length)]
                    : string.Empty
            });
        }
        catch (Exception ex)
        {
            return Results.Problem(
                detail: ex.Message,
                statusCode: 500);
        }
    });

// Test generating an embedding using Azure AI Foundry.
app.MapGet(
    "/api/pdf/test-embedding",
    async (EmbeddingService embeddingService) =>
    {
        try
        {
            string sampleText =
                "This is a test sentence for generating embeddings.";

            ReadOnlyMemory<float> vector =
                await embeddingService.GenerateEmbeddingAsync(sampleText);

            return Results.Ok(new
            {
                status = "Success",
                message = "Embedding generated successfully.",
                vectorDimensions = vector.Length,
                firstFiveValues = vector.ToArray()
                    .Take(5)
                    .ToArray()
            });
        }
        catch (Exception ex)
        {
            return Results.Problem(
                detail: ex.Message,
                statusCode: 500);
        }
    });

// Test connectivity to Azure AI Search.
app.MapGet(
    "/api/search/test-connection",
    async (AzureSearchService azureSearchService) =>
    {
        try
        {
            long documentCount =
                await azureSearchService.GetDocumentCountAsync();

            return Results.Ok(new
            {
                status = "Success",
                message = "Connected to Azure AI Search successfully.",
                indexName = "pdf-chat-index",
                documentCount
            });
        }
        catch (Exception ex)
        {
            return Results.Problem(
                detail: ex.Message,
                statusCode: 500);
        }
    });

// Manual PDF indexing endpoint.
// Do not run this endpoint again.
app.MapPost(
    "/api/pdf/index",
    async (PdfIndexingService pdfIndexingService) =>
    {
        try
        {
            int uploadedChunks =
                await pdfIndexingService.IndexPdfAsync();

            return Results.Ok(new
            {
                status = "Success",
                message = "PDF indexed successfully.",
                uploadedChunks
            });
        }
        catch (Exception ex)
        {
            return Results.Problem(
                detail: ex.Message,
                statusCode: 500);
        }
    });

// Diagnostic endpoint for tenant-isolated vector search.
app.MapPost(
    "/api/search/test-vector",
    async (
        ChatRequest request,
        HttpContext httpContext,
        ChatbotManagementService chatbotService,
        EmbeddingService embeddingService,
        AzureSearchService azureSearchService) =>
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Question))
            {
                return Results.BadRequest(new
                {
                    message = "Please enter a question."
                });
            }

            if (request.PublicId == Guid.Empty)
            {
                return Results.BadRequest(new
                {
                    message = "A valid chatbot PublicId is required."
                });
            }

            var businessIdValue = httpContext.User
                .FindFirst("businessId")?.Value;

            if (!Guid.TryParse(businessIdValue, out Guid businessId))
            {
                return Results.Unauthorized();
            }

            var chatbot =
                await chatbotService.GetActiveChatbotByPublicIdAsync(
                    request.PublicId);

            if (chatbot == null || chatbot.BusinessId != businessId)
            {
                return Results.NotFound(new
                {
                    message = "Active chatbot not found."
                });
            }

            ReadOnlyMemory<float> questionVector =
                await embeddingService.GenerateEmbeddingAsync(
                    request.Question);

            List<PdfChunkDocument> matchingChunks =
                await azureSearchService.SearchSimilarChunksAsync(
                    questionVector,
                    businessId,
                    chatbot.ChatbotId);

            return Results.Ok(new
            {
                status = "Success",
                retrievedChunks = matchingChunks.Count,
                results = matchingChunks.Select(chunk => new
                {
                    chunk.Id,
                    chunk.FileName,
                    chunk.ChunkNumber,
                    chunk.Content
                })
            });
        }
        catch (Exception ex)
        {
            return Results.Problem(
                detail: ex.Message,
                statusCode: 500);
        }
    })
    .RequireAuthorization();

// Main chatbot endpoint.
// This remains public for visitors using the embeddable chatbot.
app.MapPost(
    "/api/chat/ask",
    async (
        ChatRequest request,
        HttpContext httpContext,
        ChatbotManagementService chatbotService,
        EmbeddingService embeddingService,
        AzureSearchService azureSearchService,
        ChatService chatService,
        ILogger<Program> logger) =>
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Question))
            {
                return Results.BadRequest(new
                {
                    message = "Please enter a question."
                });
            }

            if (request.PublicId == Guid.Empty)
            {
                return Results.BadRequest(new
                {
                    message = "A valid chatbot PublicId is required."
                });
            }

            // Find the active chatbot using its public identifier.
            var chatbot =
                await chatbotService.GetActiveChatbotByPublicIdAsync(
                    request.PublicId);

            if (chatbot == null)
            {
                return Results.NotFound(new
                {
                    message = "Active chatbot not found."
                });
            }

            // Read the website origin sent by the browser.
            string origin =
                httpContext.Request.Headers["Origin"].ToString();

            // Reject requests that do not include a valid Origin header.
            if (string.IsNullOrWhiteSpace(origin))
            {
                return Results.Json(
                    new
                    {
                        message = "The website origin is required."
                    },
                    statusCode: StatusCodes.Status403Forbidden);
            }

            // Allow localhost only when running in Development mode.
            bool isLocalhostDevelopment =
                app.Environment.IsDevelopment() &&
                Uri.TryCreate(
                    origin,
                    UriKind.Absolute,
                    out var originUri) &&
                (originUri.Host.Equals(
                    "localhost",
                    StringComparison.OrdinalIgnoreCase) ||
                 originUri.Host.Equals(
                    "127.0.0.1",
                    StringComparison.OrdinalIgnoreCase));

            // For all non-localhost requests, check the registered domains.
            if (!isLocalhostDevelopment)
            {
                bool domainAllowed =
                    await chatbotService.IsDomainAllowedAsync(
                        chatbot.BusinessId,
                        chatbot.ChatbotId,
                        origin);

                if (!domainAllowed)
                {
                    logger.LogWarning(
                        "Chat request rejected for chatbot {ChatbotId} from origin {Origin}.",
                        chatbot.ChatbotId,
                        origin);

                    return Results.Json(
                        new
                        {
                            message =
                                "This website domain is not authorized to use this chatbot."
                        },
                        statusCode: StatusCodes.Status403Forbidden);
                }
            }

            // Generate an embedding for the visitor's question.
            ReadOnlyMemory<float> questionVector =
                await embeddingService.GenerateEmbeddingAsync(
                    request.Question);

            // Retrieve relevant PDF chunks for this chatbot only.
            List<PdfChunkDocument> matchingChunks =
                await azureSearchService.SearchSimilarChunksAsync(
                    questionVector,
                    chatbot.BusinessId,
                    chatbot.ChatbotId);

            if (matchingChunks.Count == 0)
            {
                return Results.Ok(new ChatResponse
                {
                    Answer =
                        "The PDF does not provide enough information to answer this question.",
                    RetrievedChunks = 0
                });
            }

            // Build the context from the retrieved PDF chunks.
            string context = string.Join(
                "\n\n",
                matchingChunks.Select((chunk, index) =>
                    $"PDF Source {index + 1}:\n{chunk.Content}"));

            // Generate the answer using the retrieved PDF content.
            string answer =
                await chatService.GenerateAnswerAsync(
                    request.Question,
                    context);

            return Results.Ok(new ChatResponse
            {
                Answer = answer,
                RetrievedChunks = matchingChunks.Count
            });
        }
        catch (Exception ex)
        {
            logger.LogError(
                ex,
                "An error occurred while processing the chat question.");

            return Results.Problem(
                detail: "An error occurred while processing your question.",
                statusCode: 500);
        }
    });

// React SPA fallback.
app.MapFallbackToFile("index.html");

app.Run();