using FleetIQ.API.Models;
using Microsoft.EntityFrameworkCore;

namespace FleetIQ.API.Data;

public class FleetDbContext : DbContext
{
    public FleetDbContext(DbContextOptions<FleetDbContext> options) : base(options) { }

    public DbSet<Role> Roles => Set<Role>();
    public DbSet<Client> Clients => Set<Client>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Driver> Drivers => Set<Driver>();
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<Trip> Trips => Set<Trip>();
    public DbSet<FuelRecord> FuelRecords => Set<FuelRecord>();
    public DbSet<VehicleSensorRecord> VehicleSensorRecords => Set<VehicleSensorRecord>();
    public DbSet<MaintenanceRecord> MaintenanceRecords => Set<MaintenanceRecord>();
    public DbSet<MaintenancePrediction> MaintenancePredictions => Set<MaintenancePrediction>();
    public DbSet<DriverBehaviourRecord> DriverBehaviourRecords => Set<DriverBehaviourRecord>();
    public DbSet<Recommendation> Recommendations => Set<Recommendation>();
    public DbSet<Alert> Alerts => Set<Alert>();
    public DbSet<VehicleCost> VehicleCosts => Set<VehicleCost>();
    public DbSet<DataImportHistory> DataImportHistory => Set<DataImportHistory>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Role>().HasIndex(r => r.Name).IsUnique();
        modelBuilder.Entity<Client>().HasIndex(c => c.Email).IsUnique();
        modelBuilder.Entity<User>().HasIndex(u => u.Email).IsUnique();
        modelBuilder.Entity<Driver>().HasIndex(d => d.LicenseNumber).IsUnique();
        modelBuilder.Entity<Vehicle>().HasIndex(v => v.VehicleCode).IsUnique();
        modelBuilder.Entity<Vehicle>().HasIndex(v => v.RegistrationNumber).IsUnique();
        modelBuilder.Entity<FuelRecord>().HasIndex(f => new { f.VehicleId, f.RecordDate });
        modelBuilder.Entity<VehicleSensorRecord>().HasIndex(s => new { s.VehicleId, s.RecordedAt });
        modelBuilder.Entity<Trip>().HasIndex(t => new { t.VehicleId, t.TripDate });
    }
}
