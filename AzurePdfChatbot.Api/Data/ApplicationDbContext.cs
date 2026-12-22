
using AzurePdfChatbot.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AzurePdfChatbot.Api.Data;

public class ApplicationDbContext : DbContext
{
    // Constructor receives database configuration.
    public ApplicationDbContext(
        DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    // Map C# models to SQL Server tables.
    public DbSet<Business> Businesses => Set<Business>();

    public DbSet<User> Users => Set<User>();

    public DbSet<Chatbot> Chatbots => Set<Chatbot>();

    public DbSet<Document> Documents => Set<Document>();

    public DbSet<ChatbotUsage> ChatbotUsage => Set<ChatbotUsage>();

    public DbSet<ChatbotDomain> ChatbotDomains => Set<ChatbotDomain>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Composite alternate key for chatbot ownership.
        modelBuilder.Entity<Chatbot>()
            .HasAlternateKey(c => new { c.BusinessId, c.ChatbotId });

        // Composite alternate key for user ownership.
        modelBuilder.Entity<User>()
            .HasAlternateKey(u => new { u.BusinessId, u.UserId });

        // A user must belong to an existing business.
        modelBuilder.Entity<User>()
            .HasOne<Business>()
            .WithMany()
            .HasForeignKey(u => u.BusinessId);

        // A chatbot must belong to an existing business.
        modelBuilder.Entity<Chatbot>()
            .HasOne<Business>()
            .WithMany()
            .HasForeignKey(c => c.BusinessId);

        // A chatbot creator must belong to the same business.
        modelBuilder.Entity<Chatbot>()
            .HasOne<User>()
            .WithMany()
            .HasForeignKey("BusinessId", "CreatedByUserId")
            .HasPrincipalKey("BusinessId", "UserId")
            .IsRequired(false);

        // A document must belong to the same business as its chatbot.
        modelBuilder.Entity<Document>()
            .HasOne<Chatbot>()
            .WithMany()
            .HasForeignKey(d => new { d.BusinessId, d.ChatbotId })
            .HasPrincipalKey(c => new { c.BusinessId, c.ChatbotId });

        // A domain must belong to the same business as its chatbot.
        modelBuilder.Entity<ChatbotDomain>()
            .HasOne<Chatbot>()
            .WithMany()
            .HasForeignKey(d => new { d.BusinessId, d.ChatbotId })
            .HasPrincipalKey(c => new { c.BusinessId, c.ChatbotId });

        // Usage records must belong to the same business as their chatbot.
        modelBuilder.Entity<ChatbotUsage>()
            .HasOne<Chatbot>()
            .WithMany()
            .HasForeignKey(u => new { u.BusinessId, u.ChatbotId })
            .HasPrincipalKey(c => new { c.BusinessId, c.ChatbotId });
    }
}
