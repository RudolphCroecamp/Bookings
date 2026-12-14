
using Bookings.Data;
using Bookings.Entities.Models;
using Microsoft.EntityFrameworkCore;

namespace Bookings.Services.AI
{
    public class ConversationService
    {
        private readonly BookingDbContext _context;

        private const int ConversationExpiryHours = 24;
        private const int MaxHistoryMessages = 20;

        public ConversationService(BookingDbContext context)
        {
            _context = context;
        }

        // Find an existing conversation or create a new one.
        public async Task<Conversation> GetOrCreateAsync(
            Guid businessId,
            string customerPhone,
            ConversationChannel channel,
            CancellationToken cancellationToken = default)
        {
            if (businessId == Guid.Empty)
                throw new ArgumentException("Business ID is required.");

            if (string.IsNullOrWhiteSpace(customerPhone))
                throw new ArgumentException("Customer phone is required.");

            customerPhone = customerPhone.Trim();

            var businessExists = await _context.Businesses
                .AnyAsync(
                    b => b.BusinessId == businessId && b.IsActive,
                    cancellationToken);

            if (!businessExists)
                throw new InvalidOperationException(
                    "Business not found or inactive.");

            var now = DateTime.UtcNow;

            var conversation = await _context.Conversations
                .FirstOrDefaultAsync(
                    c => c.BusinessId == businessId &&
                         c.CustomerPhone == customerPhone &&
                         c.Channel == channel,
                    cancellationToken);

            if (conversation != null)
            {
                // Reset an expired conversation.
                if (!conversation.IsActive || conversation.ExpiresAt <= now)
                {
                    var oldMessages = await _context.ConversationMessages
                        .Where(m => m.ConversationId == conversation.Id)
                        .ToListAsync(cancellationToken);

                    _context.ConversationMessages.RemoveRange(oldMessages);

                    conversation.ServiceId = null;
                    conversation.AppointmentDate = null;
                    conversation.PreferredStartTime = null;
                    conversation.PreferredEndTime = null;
                    conversation.SelectedStartTimeUtc = null;
                    conversation.SelectedEndTimeUtc = null;
                    conversation.CustomerName = null;

                    conversation.IsActive = true;
                    conversation.CreatedAt = now;
                }

                conversation.UpdatedAt = now;
                conversation.LastActivityAt = now;
                conversation.ExpiresAt =
                    now.AddHours(ConversationExpiryHours);

                await _context.SaveChangesAsync(cancellationToken);

                return conversation;
            }

            // Create a new conversation.
            conversation = new Conversation
            {
                Id = Guid.NewGuid(),
                BusinessId = businessId,
                CustomerPhone = customerPhone,
                Channel = channel,
                IsActive = true,
                CreatedAt = now,
                UpdatedAt = now,
                LastActivityAt = now,
                ExpiresAt = now.AddHours(ConversationExpiryHours)
            };

            _context.Conversations.Add(conversation);

            await _context.SaveChangesAsync(cancellationToken);

            return conversation;
        }

        // Retrieve the most recent conversation messages.
        public async Task<List<ConversationMessage>> GetRecentMessagesAsync(
            Guid conversationId,
            CancellationToken cancellationToken = default)
        {
            var messages = await _context.ConversationMessages
                .AsNoTracking()
                .Where(m => m.ConversationId == conversationId)
                .OrderByDescending(m => m.CreatedAt)
                .ThenByDescending(m => m.Id)
                .Take(MaxHistoryMessages)
                .ToListAsync(cancellationToken);

            messages.Reverse();

            return messages;
        }

        // Save a customer or assistant message.
        public async Task AddMessageAsync(
            Guid conversationId,
            string role,
            string content,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(content))
                return;

            if (role != "user" && role != "assistant")
                throw new ArgumentException(
                    "Message role must be user or assistant.");

            var conversation = await _context.Conversations
                .FirstOrDefaultAsync(
                    c => c.Id == conversationId,
                    cancellationToken);

            if (conversation == null || !conversation.IsActive)
                throw new InvalidOperationException(
                    "Active conversation not found.");

            var now = DateTime.UtcNow;

            var message = new ConversationMessage
            {
                Id = Guid.NewGuid(),
                ConversationId = conversationId,
                Role = role,
                Content = content.Trim(),
                CreatedAt = now
            };

            _context.ConversationMessages.Add(message);

            conversation.UpdatedAt = now;
            conversation.LastActivityAt = now;
            conversation.ExpiresAt =
                now.AddHours(ConversationExpiryHours);

            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
