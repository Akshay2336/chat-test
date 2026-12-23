
using AzurePdfChatbot.Api.Data;
using AzurePdfChatbot.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AzurePdfChatbot.Api.Services;

public class ChatbotManagementService
{
    private readonly ApplicationDbContext _context;
    private readonly DocumentManagementService _documentService;

    public ChatbotManagementService(
        ApplicationDbContext context,
        DocumentManagementService documentService)
    {
        _context = context;
        _documentService = documentService;
    }

    // Creates a chatbot and automatically registers its website domain.
    public async Task<CreateChatbotResponse> CreateChatbotAsync(
        CreateChatbotRequest request,
        Guid businessId,
        Guid userId)
    {
        // Read and normalize the domain entered in the dashboard.
        string domainInput = request.WebsiteDomain?.Trim() ?? "";

        // Allow users to enter example.com or https://example.com.
        if (!domainInput.StartsWith("http://", StringComparison.OrdinalIgnoreCase) &&
            !domainInput.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
        {
            domainInput = "https://" + domainInput;
        }

        // Validate the website URL.
        if (!Uri.TryCreate(
            domainInput,
            UriKind.Absolute,
            out var domainUri) ||
            (domainUri.Scheme != Uri.UriSchemeHttp &&
             domainUri.Scheme != Uri.UriSchemeHttps) ||
            string.IsNullOrWhiteSpace(domainUri.Host) ||
            !string.IsNullOrEmpty(domainUri.UserInfo) ||
            !string.IsNullOrEmpty(domainUri.Query) ||
            !string.IsNullOrEmpty(domainUri.Fragment) ||
            domainUri.AbsolutePath != "/")
        {
            throw new ArgumentException(
                "Please enter a valid website domain, such as example.com.");
        }

        // Store only the normalized hostname, without protocol or path.
        string websiteDomain = domainUri.Host
            .TrimEnd('.')
            .ToLowerInvariant();

        // Create the chatbot.
        var chatbot = new Chatbot
        {
            ChatbotId = Guid.NewGuid(),
            BusinessId = businessId,
            CreatedByUserId = userId,
            ChatbotName = request.ChatbotName.Trim(),
            PublicId = Guid.NewGuid(),
            WelcomeMessage = request.WelcomeMessage,
            SystemPrompt = request.SystemPrompt,
            CreatedAt = DateTime.UtcNow,
            IsActive = true
        };

        // Automatically register the website domain for this chatbot.
        var chatbotDomain = new ChatbotDomain
        {
            DomainId = Guid.NewGuid(),
            BusinessId = businessId,
            ChatbotId = chatbot.ChatbotId,
            Domain = websiteDomain,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        // Add both records to the database context.
        _context.Chatbots.Add(chatbot);
        _context.ChatbotDomains.Add(chatbotDomain);

        // Save the chatbot and domain together.
        await _context.SaveChangesAsync();

        // Return the created chatbot details.
        return new CreateChatbotResponse
        {
            ChatbotId = chatbot.ChatbotId,
            BusinessId = chatbot.BusinessId,
            CreatedByUserId = userId,
            ChatbotName = chatbot.ChatbotName,
            PublicId = chatbot.PublicId,
            WelcomeMessage = chatbot.WelcomeMessage,
            SystemPrompt = chatbot.SystemPrompt,
            CreatedAt = chatbot.CreatedAt,
            IsActive = chatbot.IsActive
        };
    }

    // Gets all chatbots belonging to the authenticated business.
    public async Task<List<ChatbotListResponse>> GetChatbotsAsync(
        Guid businessId)
    {
        return await _context.Chatbots
            .Where(chatbot => chatbot.BusinessId == businessId)
            .OrderByDescending(chatbot => chatbot.CreatedAt)
            .Select(chatbot => new ChatbotListResponse
            {
                ChatbotId = chatbot.ChatbotId,
                PublicId = chatbot.PublicId,
                ChatbotName = chatbot.ChatbotName,
                WelcomeMessage = chatbot.WelcomeMessage,
                CreatedAt = chatbot.CreatedAt,
                IsActive = chatbot.IsActive
            })
            .ToListAsync();
    }

    // Gets one chatbot belonging to the authenticated business.
    public async Task<ChatbotDetailsResponse?> GetChatbotByIdAsync(
        Guid chatbotId,
        Guid businessId)
    {
        return await _context.Chatbots
            .Where(chatbot =>
                chatbot.ChatbotId == chatbotId &&
                chatbot.BusinessId == businessId)
            .Select(chatbot => new ChatbotDetailsResponse
            {
                ChatbotId = chatbot.ChatbotId,
                PublicId = chatbot.PublicId,
                ChatbotName = chatbot.ChatbotName,
                WelcomeMessage = chatbot.WelcomeMessage,
                SystemPrompt = chatbot.SystemPrompt,
                CreatedAt = chatbot.CreatedAt,
                IsActive = chatbot.IsActive
            })
            .FirstOrDefaultAsync();
    }

    // Updates a chatbot belonging to the authenticated business.
    public async Task<ChatbotDetailsResponse?> UpdateChatbotAsync(
        Guid chatbotId,
        Guid businessId,
        UpdateChatbotRequest request)
    {
        var chatbot = await _context.Chatbots
            .FirstOrDefaultAsync(chatbot =>
                chatbot.ChatbotId == chatbotId &&
                chatbot.BusinessId == businessId);

        if (chatbot == null)
        {
            return null;
        }

        chatbot.ChatbotName = request.ChatbotName.Trim();
        chatbot.WelcomeMessage = request.WelcomeMessage;
        chatbot.SystemPrompt = request.SystemPrompt;

        await _context.SaveChangesAsync();

        return new ChatbotDetailsResponse
        {
            ChatbotId = chatbot.ChatbotId,
            PublicId = chatbot.PublicId,
            ChatbotName = chatbot.ChatbotName,
            WelcomeMessage = chatbot.WelcomeMessage,
            SystemPrompt = chatbot.SystemPrompt,
            CreatedAt = chatbot.CreatedAt,
            IsActive = chatbot.IsActive
        };
    }

    // Deactivates a chatbot belonging to the authenticated business.
    public async Task<bool> DeactivateChatbotAsync(
        Guid chatbotId,
        Guid businessId)
    {
        var chatbot = await _context.Chatbots
            .FirstOrDefaultAsync(chatbot =>
                chatbot.ChatbotId == chatbotId &&
                chatbot.BusinessId == businessId);

        if (chatbot == null)
        {
            return false;
        }

        chatbot.IsActive = false;
        await _context.SaveChangesAsync();

        return true;
    }

    // Permanently deletes a chatbot and its associated resources.
    public async Task<bool> DeleteChatbotAsync(
        Guid chatbotId,
        Guid businessId,
        CancellationToken cancellationToken = default)
    {
        // Find the chatbot using both IDs to enforce ownership.
        var chatbot = await _context.Chatbots
            .FirstOrDefaultAsync(
                item =>
                    item.ChatbotId == chatbotId &&
                    item.BusinessId == businessId,
                cancellationToken);

        if (chatbot == null)
        {
            return false;
        }

        // Load all documents belonging to this chatbot.
        var documents = await _context.Documents
            .Where(document =>
                document.BusinessId == businessId &&
                document.ChatbotId == chatbotId)
            .ToListAsync(cancellationToken);

        // Check every document before deleting anything.
        if (documents.Any(document =>
            document.ProcessingStatus == "Processing"))
        {
            throw new InvalidOperationException(
                "This chatbot has a PDF currently being processed. " +
                "Wait until processing finishes before deleting the chatbot.");
        }

        // Delete each PDF using the existing document deletion service.
        foreach (var document in documents)
        {
            await _documentService.DeleteDocumentAsync(
                businessId,
                chatbotId,
                document.DocumentId,
                cancellationToken);
        }

        // Remove domain records associated with this chatbot.
        var domains = await _context.ChatbotDomains
            .Where(domain =>
                domain.BusinessId == businessId &&
                domain.ChatbotId == chatbotId)
            .ToListAsync(cancellationToken);

        _context.ChatbotDomains.RemoveRange(domains);

        // Remove usage records associated with this chatbot.
        var usageRecords = await _context.ChatbotUsage
            .Where(usage =>
                usage.BusinessId == businessId &&
                usage.ChatbotId == chatbotId)
            .ToListAsync(cancellationToken);

        _context.ChatbotUsage.RemoveRange(usageRecords);

        // Finally remove the chatbot itself.
        _context.Chatbots.Remove(chatbot);

        await _context.SaveChangesAsync(cancellationToken);

        return true;
    }

    // Finds an active chatbot using its public identifier.
    public async Task<Chatbot?> GetActiveChatbotByPublicIdAsync(
        Guid publicId)
    {
        return await _context.Chatbots
            .FirstOrDefaultAsync(chatbot =>
                chatbot.PublicId == publicId &&
                chatbot.IsActive);
    }

    // Checks whether a website domain is registered and active for a chatbot.
    public async Task<bool> IsDomainAllowedAsync(
        Guid businessId,
        Guid chatbotId,
        string origin)
    {
        // Validate the website Origin header.
        if (!Uri.TryCreate(origin, UriKind.Absolute, out var originUri))
        {
            return false;
        }

        if (originUri.Scheme != Uri.UriSchemeHttp &&
            originUri.Scheme != Uri.UriSchemeHttps)
        {
            return false;
        }

        // Normalize the requesting website hostname.
        string requestDomain = originUri.Host
            .TrimEnd('.')
            .ToLowerInvariant();

        // Retrieve active domains registered for this chatbot.
        var registeredDomains = await _context.ChatbotDomains
            .Where(domain =>
                domain.BusinessId == businessId &&
                domain.ChatbotId == chatbotId &&
                domain.IsActive)
            .Select(domain => domain.Domain)
            .ToListAsync();

        // Compare normalized hostnames.
        return registeredDomains.Any(domain =>
        {
            string value = domain.Trim();

            if (!Uri.TryCreate(value, UriKind.Absolute, out var domainUri))
            {
                if (!Uri.TryCreate(
                    "https://" + value,
                    UriKind.Absolute,
                    out domainUri))
                {
                    return false;
                }
            }

            return string.Equals(
                domainUri.Host.TrimEnd('.'),
                requestDomain,
                StringComparison.OrdinalIgnoreCase);
        });
    }
}
