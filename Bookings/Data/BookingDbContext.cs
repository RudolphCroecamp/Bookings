
using Bookings.Entities.Models;
using Microsoft.EntityFrameworkCore;

namespace Bookings.Data
{
    public class BookingDbContext : DbContext
    {
        public BookingDbContext(DbContextOptions<BookingDbContext> options)
            : base(options)
        {
        }

        public DbSet<Business> Businesses => Set<Business>();
        public DbSet<OperatingHours> OperatingHours => Set<OperatingHours>();
        public DbSet<Service> Services => Set<Service>();
        public DbSet<Appointment> Appointments => Set<Appointment>();
        public DbSet<User> Users => Set<User>();
        public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

        // Loyalty
        public DbSet<LoyaltyProgram> LoyaltyPrograms => Set<LoyaltyProgram>();
        public DbSet<CustomerReward> CustomerRewards => Set<CustomerReward>();
        public DbSet<LoyaltyProgramService> LoyaltyProgramServices => Set<LoyaltyProgramService>();

        public DbSet<BusinessWhatsAppAccount> BusinessWhatsAppAccounts { get; set; }

        public DbSet<Conversation> Conversations => Set<Conversation>();
        public DbSet<ConversationMessage> ConversationMessages => Set<ConversationMessage>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // User email must be unique.
            modelBuilder.Entity<User>()
                .HasIndex(u => u.NormalizedEmail)
                .IsUnique();

            // User -> Businesses (one-to-many).
            modelBuilder.Entity<Business>()
                .HasOne(b => b.Owner)
                .WithMany(u => u.Businesses)
                .HasForeignKey(b => b.OwnerId)
                .OnDelete(DeleteBehavior.Restrict);

            // User -> RefreshTokens (one-to-many).
            modelBuilder.Entity<RefreshToken>()
                .HasOne(r => r.User)
                .WithMany(u => u.RefreshTokens)
                .HasForeignKey(r => r.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            // Business -> Services.
            modelBuilder.Entity<Service>()
                .HasOne(s => s.Business)
                .WithMany(b => b.Services)
                .HasForeignKey(s => s.BusinessId);

            // Business -> Appointments.
            modelBuilder.Entity<Appointment>()
                .HasOne(a => a.Business)
                .WithMany(b => b.Appointments)
                .HasForeignKey(a => a.BusinessId);

            // Appointment -> Service.
            modelBuilder.Entity<Appointment>()
                    .HasOne(a => a.Service)
                    .WithMany()
                    .HasForeignKey(a => a.ServiceId)
                    .OnDelete(DeleteBehavior.Restrict);

            // Business -> OperatingHours.
            modelBuilder.Entity<OperatingHours>()
                .HasOne(o => o.Business)
                .WithMany(b => b.OperatingHours)
                .HasForeignKey(o => o.BusinessId);

            // Appointment timestamps.
            modelBuilder.Entity<Appointment>()
                .Property(a => a.StartTime)
                .HasColumnType("timestamp with time zone");

            modelBuilder.Entity<Appointment>()
                .Property(a => a.EndTime)
                .HasColumnType("timestamp with time zone");

            // Normalised customer phone.
            modelBuilder.Entity<Appointment>()
                .Property(a => a.NormalizedCustomerPhone)
                .HasMaxLength(20)
                .IsRequired();

            modelBuilder.Entity<Appointment>()
                .HasIndex(a => new
                {
                    a.BusinessId,
                    a.NormalizedCustomerPhone,
                    a.Status
                });

            // ==========================================
            // LOYALTY PROGRAM
            // ==========================================

            modelBuilder.Entity<LoyaltyProgram>(entity =>
            {
                entity.HasKey(p => p.Id);

                entity.Property(p => p.Name)
                    .HasMaxLength(100)
                    .IsRequired();

                entity.Property(p => p.RewardDescription)
                    .HasMaxLength(500)
                    .IsRequired();

                entity.Property(p => p.RewardValue)
                    .HasPrecision(10, 2);

                entity.Property(p => p.RewardType)
                    .HasConversion<int>();

                entity.Property(p => p.CreatedAt)
                    .HasColumnType("timestamp with time zone");

                entity.Property(p => p.UpdatedAt)
                    .HasColumnType("timestamp with time zone");

                // One loyalty programme per business.
                entity.HasIndex(p => p.BusinessId)
                    .IsUnique();

                entity.HasOne(p => p.Business)
                    .WithMany()
                    .HasForeignKey(p => p.BusinessId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            // ==========================================
            // CUSTOMER REWARDS
            // ==========================================

            modelBuilder.Entity<CustomerReward>(entity =>
            {
                entity.HasKey(r => r.Id);

                entity.Property(r => r.CustomerPhone)
                    .HasMaxLength(20)
                    .IsRequired();

                entity.Property(r => r.RewardDescription)
                    .HasMaxLength(500)
                    .IsRequired();

                entity.Property(r => r.RewardValue)
                    .HasPrecision(10, 2);

                entity.Property(r => r.RewardType)
                    .HasConversion<int>();

                entity.Property(r => r.Status)
                    .HasConversion<int>();

                entity.Property(r => r.EarnedAt)
                    .HasColumnType("timestamp with time zone");

                entity.Property(r => r.ExpiresAt)
                    .HasColumnType("timestamp with time zone");

                entity.Property(r => r.RedeemedAt)
                    .HasColumnType("timestamp with time zone");

                // Prevent the same customer earning the same
                // milestone reward more than once.
                entity.HasIndex(r => new
                {
                    r.BusinessId,
                    r.LoyaltyProgramId,
                    r.CustomerPhone,
                    r.VisitMilestone
                })
                .IsUnique();

                // Efficient customer reward lookups.
                entity.HasIndex(r => new
                {
                    r.BusinessId,
                    r.CustomerPhone,
                    r.Status
                });

                // Business -> CustomerRewards.
                entity.HasOne(r => r.Business)
                    .WithMany()
                    .HasForeignKey(r => r.BusinessId)
                    .OnDelete(DeleteBehavior.Restrict);

                // LoyaltyProgram -> CustomerRewards.
                entity.HasOne(r => r.LoyaltyProgram)
                    .WithMany(p => p.Rewards)
                    .HasForeignKey(r => r.LoyaltyProgramId)
                    .OnDelete(DeleteBehavior.Restrict);

                // Reward -> Redeemed Appointment.
                // If the appointment is deleted, preserve the reward.
                entity.HasOne(r => r.RedeemedAppointment)
                    .WithMany()
                    .HasForeignKey(r => r.RedeemedAppointmentId)
                    .OnDelete(DeleteBehavior.SetNull);



                // ==========================================
                // LOYALTY PROGRAM QUALIFYING SERVICES
                // ==========================================

                modelBuilder.Entity<LoyaltyProgramService>(entity =>
                {
                    entity.HasKey(x => x.Id);

                    // Prevent duplicate service assignments.
                    entity.HasIndex(x => new
                    {
                        x.LoyaltyProgramId,
                        x.ServiceId
                    }).IsUnique();

                    entity.HasOne(x => x.LoyaltyProgram)
                        .WithMany(p => p.QualifyingServices)
                        .HasForeignKey(x => x.LoyaltyProgramId)
                        .OnDelete(DeleteBehavior.Cascade);

                    entity.HasOne(x => x.Service)
                        .WithMany()
                        .HasForeignKey(x => x.ServiceId)
                        .OnDelete(DeleteBehavior.Restrict);
                });

                // ==========================================
                // LOYALTY PROGRAM REWARD SERVICE
                // ==========================================

                modelBuilder.Entity<LoyaltyProgram>()
                    .HasOne(p => p.RewardService)
                    .WithMany()
                    .HasForeignKey(p => p.RewardServiceId)
                    .OnDelete(DeleteBehavior.Restrict);





                modelBuilder.Entity<BusinessWhatsAppAccount>()
                    .HasOne(w => w.Business)
                    .WithOne()
                    .HasForeignKey<BusinessWhatsAppAccount>(
                        w => w.BusinessId)
                    .OnDelete(DeleteBehavior.Cascade);

                modelBuilder.Entity<BusinessWhatsAppAccount>()
                    .HasIndex(w => w.BusinessId)
                    .IsUnique();

                modelBuilder.Entity<BusinessWhatsAppAccount>()
                    .HasIndex(w => w.PhoneNumberId)
                    .IsUnique();





                // ==========================================
                // AI CONVERSATIONS
                // ==========================================

                modelBuilder.Entity<Conversation>(entity =>
                {
                    entity.HasKey(c => c.Id);

                    entity.Property(c => c.CustomerPhone)
                        .HasMaxLength(20)
                        .IsRequired();

                    entity.Property(c => c.Channel)
                        .HasConversion<int>();

                    entity.Property(c => c.AppointmentDate)
                        .HasColumnType("date");

                    entity.Property(c => c.PreferredStartTime)
                        .HasColumnType("time without time zone");

                    entity.Property(c => c.PreferredEndTime)
                        .HasColumnType("time without time zone");

                    entity.Property(c => c.SelectedStartTimeUtc)
                        .HasColumnType("timestamp with time zone");

                    entity.Property(c => c.SelectedEndTimeUtc)
                        .HasColumnType("timestamp with time zone");

                    entity.Property(c => c.CreatedAt)
                        .HasColumnType("timestamp with time zone");

                    entity.Property(c => c.UpdatedAt)
                        .HasColumnType("timestamp with time zone");

                    entity.Property(c => c.LastActivityAt)
                        .HasColumnType("timestamp with time zone");

                    entity.Property(c => c.ExpiresAt)
                        .HasColumnType("timestamp with time zone");

                    // One active conversation per customer, business and channel.
                    entity.HasIndex(c => new
                    {
                        c.BusinessId,
                        c.Channel,
                        c.CustomerPhone
                    })
                    .IsUnique();

                    entity.HasOne(c => c.Business)
                        .WithMany()
                        .HasForeignKey(c => c.BusinessId)
                        .OnDelete(DeleteBehavior.Cascade);

                    entity.HasMany(c => c.Messages)
                        .WithOne(m => m.Conversation)
                        .HasForeignKey(m => m.ConversationId)
                        .OnDelete(DeleteBehavior.Cascade);
                });

                // ==========================================
                // AI CONVERSATION MESSAGES
                // ==========================================

                modelBuilder.Entity<ConversationMessage>(entity =>
                {
                    entity.HasKey(m => m.Id);

                    entity.Property(m => m.Role)
                        .HasMaxLength(20)
                        .IsRequired();

                    entity.Property(m => m.Content)
                        .IsRequired();

                    entity.Property(m => m.CreatedAt)
                        .HasColumnType("timestamp with time zone");

                    entity.HasIndex(m => new
                    {
                        m.ConversationId,
                        m.CreatedAt
                    });
                });

            });
        }
    }
}
