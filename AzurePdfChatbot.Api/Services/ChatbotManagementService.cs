
using AzurePdfChatbot.Api.Data;
using AzurePdfChatbot.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AzurePdfChatbot.Api.Services;

public class ChatbotManagementService
{
    private readonly ApplicationDbContext _context;

    public ChatbotManagementService(ApplicationDbContext context)
    {
        _context = context;
    }

    // Creates a chatbot for the authenticated business owner.
    public async Task<CreateChatbotResponse> CreateChatbotAsync(
        CreateChatbotRequest request,
        Guid businessId,
        Guid userId)
    {
        // Create a new chatbot record.
        var chatbot = new Chatbot
        {
            ChatbotId = Guid.NewGuid(),

            // Associate the chatbot with the authenticated business.
            BusinessId = businessId,

            // Record the user who created the chatbot.
            CreatedByUserId = userId,

            // Set the chatbot display name.
            ChatbotName = request.ChatbotName.Trim(),

            // Generate a unique public identifier.
            PublicId = Guid.NewGuid(),

            // Set optional chatbot configuration.
            WelcomeMessage = request.WelcomeMessage,
            SystemPrompt = request.SystemPrompt,

            // Set creation date and active status.
            CreatedAt = DateTime.UtcNow,
            IsActive = true
        };

        // Add the chatbot to the database context.
        _context.Chatbots.Add(chatbot);

        // Save the chatbot to Azure SQL Database.
        await _context.SaveChangesAsync();

        // Return the newly created chatbot information.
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
        // Retrieve only chatbots owned by this business.
        var chatbots = await _context.Chatbots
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

        return chatbots;
    }

    // Gets one chatbot belonging to the authenticated business.
    public async Task<ChatbotDetailsResponse?> GetChatbotByIdAsync(
        Guid chatbotId,
        Guid businessId)
    {
        // Find the chatbot using both its ID and business ID.
        var chatbot = await _context.Chatbots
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

        // Return null if the chatbot does not exist
        // or does not belong to this business.
        return chatbot;
    }

    // Updates a chatbot belonging to the authenticated business.
    public async Task<ChatbotDetailsResponse?> UpdateChatbotAsync(
        Guid chatbotId,
        Guid businessId,
        UpdateChatbotRequest request)
    {
        // Find the chatbot using both its ID and business ID.
        var chatbot = await _context.Chatbots
            .FirstOrDefaultAsync(chatbot =>
                chatbot.ChatbotId == chatbotId &&
                chatbot.BusinessId == businessId);

        // Return null if the chatbot does not exist
        // or does not belong to this business.
        if (chatbot == null)
        {
            return null;
        }

        // Update the chatbot configuration.
        chatbot.ChatbotName = request.ChatbotName.Trim();
        chatbot.WelcomeMessage = request.WelcomeMessage;
        chatbot.SystemPrompt = request.SystemPrompt;

        // Save the updated chatbot to Azure SQL Database.
        await _context.SaveChangesAsync();

        // Return the updated chatbot information.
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
        // Find the chatbot using both its ID and business ID.
        var chatbot = await _context.Chatbots
            .FirstOrDefaultAsync(chatbot =>
                chatbot.ChatbotId == chatbotId &&
                chatbot.BusinessId == businessId);

        // Return false if the chatbot does not exist
        // or does not belong to this business.
        if (chatbot == null)
        {
            return false;
        }

        // Mark the chatbot as inactive.
        chatbot.IsActive = false;

        // Save the change to Azure SQL Database.
        await _context.SaveChangesAsync();

        return true;
    }

    // Finds an active chatbot using its public identifier.
    // Used by visitors accessing the embedded chatbot.
    public async Task<Chatbot?> GetActiveChatbotByPublicIdAsync(
        Guid publicId)
    {
        // Find the chatbot using its public ID.
        // Only active chatbots can receive visitor questions.
        return await _context.Chatbots
            .FirstOrDefaultAsync(chatbot =>
                chatbot.PublicId == publicId &&
                chatbot.IsActive);
    }
}
