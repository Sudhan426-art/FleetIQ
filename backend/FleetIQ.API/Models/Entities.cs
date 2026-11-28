using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace FleetIQ.API.Models;

public class Role
{
    public int RoleId { get; set; }
    [Required, MaxLength(50)]
    public string Name { get; set; } = string.Empty;
    [MaxLength(255)]
    public string? Description { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Client
{
    public int ClientId { get; set; }
    [Required, MaxLength(150)]
    public string CompanyName { get; set; } = string.Empty;
    [Required, MaxLength(120)]
    public string ContactPerson { get; set; } = string.Empty;
    [Required, MaxLength(150)]
    public string Email { get; set; } = string.Empty;
    [MaxLength(30)]
    public string? Phone { get; set; }
    [MaxLength(80)]
    public string? City { get; set; }
    [MaxLength(80)]
    public string Country { get; set; } = "India";
    [MaxLength(50)]
    public string SubscriptionTier { get; set; } = "Enterprise";
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class User
{
    public int UserId { get; set; }
    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;
    [Required, MaxLength(150)]
    public string Email { get; set; } = string.Empty;
    [Required, MaxLength(255)]
    public string PasswordHash { get; set; } = string.Empty;
    public int RoleId { get; set; }
    public Role? Role { get; set; }
    public int? ClientId { get; set; }
    public Client? Client { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime? LastLoginAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class Driver
{
    public int DriverId { get; set; }
    public int? ClientId { get; set; }
    public Client? Client { get; set; }
    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;
    [Required, MaxLength(50)]
    public string LicenseNumber { get; set; } = string.Empty;
    [MaxLength(30)]
    public string? Phone { get; set; }
    public int ExperienceYears { get; set; } = 1;
    public decimal SafetyScore { get; set; } = 85m;
    public decimal FuelEfficiencyScore { get; set; } = 80m;
    [MaxLength(30)]
    public string Status { get; set; } = "Active";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class Vehicle
{
    public int VehicleId { get; set; }
    [Required, MaxLength(30)]
    public string VehicleCode { get; set; } = string.Empty;
    [Required, MaxLength(30)]
    public string RegistrationNumber { get; set; } = string.Empty;
    public int? ClientId { get; set; }
    public Client? Client { get; set; }
    public int? AssignedDriverId { get; set; }
    public Driver? AssignedDriver { get; set; }
    [Required, MaxLength(50)]
    public string VehicleType { get; set; } = string.Empty;
    [Required, MaxLength(60)]
    public string Brand { get; set; } = string.Empty;
    [Required, MaxLength(60)]
    public string Model { get; set; } = string.Empty;
    public int ManufacturingYear { get; set; }
    [Required, MaxLength(30)]
    public string FuelType { get; set; } = "Diesel";
    public int EngineCapacityCc { get; set; }
    public decimal CurrentOdometerKm { get; set; }
    public decimal ExpectedMileageKmPerL { get; set; }
    [MaxLength(40)]
    public string VehicleStatus { get; set; } = "Active";
    public DateTime? LastServiceDate { get; set; }
    public DateTime? NextServiceDate { get; set; }
    public decimal? CurrentLatitude { get; set; }
    public decimal? CurrentLongitude { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class Trip
{
    public int TripId { get; set; }
    public int VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }
    public int? DriverId { get; set; }
    public Driver? Driver { get; set; }
    public DateTime TripDate { get; set; }
    [MaxLength(120)]
    public string StartLocation { get; set; } = string.Empty;
    [MaxLength(120)]
    public string EndLocation { get; set; } = string.Empty;
    public decimal StartLat { get; set; }
    public decimal StartLng { get; set; }
    public decimal EndLat { get; set; }
    public decimal EndLng { get; set; }
    public decimal DistanceKm { get; set; }
    public int DurationMinutes { get; set; }
    public int IdleDurationMinutes { get; set; }
    public decimal AverageSpeedKmh { get; set; }
    public decimal MaxSpeedKmh { get; set; }
    public decimal RouteEfficiencyPct { get; set; } = 85m;
    public bool IsSimulated { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class FuelRecord
{
    public int FuelRecordId { get; set; }
    public int VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }
    public DateTime RecordDate { get; set; }
    public decimal DistanceKm { get; set; }
    public decimal FuelConsumedLiters { get; set; }
    public decimal FuelCostInr { get; set; }
    public decimal ActualMileageKmPerL { get; set; }
    public decimal ExpectedMileageKmPerL { get; set; }
    public int IdleDurationMinutes { get; set; }
    public decimal IdleFuelLiters { get; set; }
    public decimal OdometerKm { get; set; }
    public bool IsAnomaly { get; set; }
    public decimal? AnomalyScore { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class VehicleSensorRecord
{
    [Key]
    public int SensorRecordId { get; set; }
    public int VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }
    public DateTime RecordedAt { get; set; }
    public decimal EngineTemperatureC { get; set; }
    public decimal BatteryVoltage { get; set; }
    public decimal EngineVibrationMmS { get; set; }
    public decimal OilConditionPct { get; set; }
    public decimal BrakeConditionPct { get; set; }
    public decimal TyrePressurePsi { get; set; }
    public decimal TyreWearPct { get; set; }
    public decimal OdometerKm { get; set; }
    public bool IsSimulated { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class MaintenanceRecord
{
    public int MaintenanceRecordId { get; set; }
    public int VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }
    public DateTime ServiceDate { get; set; }
    [MaxLength(80)]
    public string Category { get; set; } = string.Empty;
    [MaxLength(500)]
    public string Description { get; set; } = string.Empty;
    public decimal CostInr { get; set; }
    public decimal OdometerAtServiceKm { get; set; }
    [MaxLength(120)]
    public string? ServiceProvider { get; set; }
    public bool WasPreventive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class MaintenancePrediction
{
    [Key]
    public int PredictionId { get; set; }
    public int VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }
    public DateTime PredictedAt { get; set; } = DateTime.UtcNow;
    public decimal HealthScore { get; set; }
    [MaxLength(20)]
    public string RiskLevel { get; set; } = "LOW";
    [MaxLength(80)]
    public string PredictedCategory { get; set; } = string.Empty;
    public DateTime RecommendedInspectionDate { get; set; }
    public decimal EstimatedCostInr { get; set; }
    public decimal ConfidencePct { get; set; }
    public string SupportingDataJson { get; set; } = "{}";
    [MaxLength(1000)]
    public string Explanation { get; set; } = string.Empty;
    public bool IsDemonstrationModel { get; set; } = true;
}

public class DriverBehaviourRecord
{
    [Key]
    public int BehaviourRecordId { get; set; }
    public int DriverId { get; set; }
    public Driver? Driver { get; set; }
    public int VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }
    public DateTime RecordDate { get; set; }
    public int OverspeedingEvents { get; set; }
    public int HarshBrakingCount { get; set; }
    public int RapidAccelerationCount { get; set; }
    public int ExcessiveIdlingMinutes { get; set; }
    public decimal DistanceKm { get; set; }
    public decimal DrivingHours { get; set; }
    public decimal SafetyScore { get; set; }
    public decimal FuelEfficiencyScore { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Recommendation
{
    public int RecommendationId { get; set; }
    public int VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }
    [MaxLength(60)]
    public string Category { get; set; } = string.Empty;
    [MaxLength(300)]
    public string ProblemDetected { get; set; } = string.Empty;
    [MaxLength(600)]
    public string PossibleReasons { get; set; } = string.Empty;
    [MaxLength(1000)]
    public string SupportingData { get; set; } = string.Empty;
    [MaxLength(20)]
    public string RiskLevel { get; set; } = "MEDIUM";
    [MaxLength(600)]
    public string RecommendedSolution { get; set; } = string.Empty;
    public decimal EstimatedCostInr { get; set; }
    public decimal PotentialMonthlySavingsInr { get; set; }
    [MaxLength(20)]
    public string Priority { get; set; } = "MEDIUM";
    public decimal ConfidenceScorePct { get; set; }
    [MaxLength(30)]
    public string Status { get; set; } = "Open";
    public DateTime GeneratedAt { get; set; } = DateTime.UtcNow;
}

public class Alert
{
    public int AlertId { get; set; }
    public int VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }
    public int? DriverId { get; set; }
    public Driver? Driver { get; set; }
    [MaxLength(60)]
    public string AlertType { get; set; } = string.Empty;
    [MaxLength(20)]
    public string Priority { get; set; } = "MEDIUM";
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;
    [MaxLength(800)]
    public string Message { get; set; } = string.Empty;
    public bool IsRead { get; set; }
    public bool IsResolved { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ResolvedAt { get; set; }
}

public class VehicleCost
{
    public int VehicleCostId { get; set; }
    public int VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }
    public DateTime CostMonth { get; set; }
    public decimal FuelCostInr { get; set; }
    public decimal MaintenanceCostInr { get; set; }
    public decimal OtherCostInr { get; set; }
    public decimal TotalDistanceKm { get; set; }
    public decimal CostPerKmInr { get; set; }
    public decimal PotentialSavingsInr { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class DataImportHistory
{
    [Key]
    public int ImportId { get; set; }
    [MaxLength(255)]
    public string FileName { get; set; } = string.Empty;
    [MaxLength(20)]
    public string FileType { get; set; } = "CSV";
    public int? UploadedByUserId { get; set; }
    public User? UploadedByUser { get; set; }
    public int TotalRows { get; set; }
    public int ValidRows { get; set; }
    public int InvalidRows { get; set; }
    [MaxLength(30)]
    public string Status { get; set; } = "Completed";
    public string? ValidationSummary { get; set; }
    public DateTime ImportedAt { get; set; } = DateTime.UtcNow;
}
