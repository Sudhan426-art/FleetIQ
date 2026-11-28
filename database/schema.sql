-- ============================================================================
-- FleetIQ - AI-Powered Intelligent Fleet Management & Predictive Maintenance
-- Microsoft SQL Server Database Schema
-- ============================================================================

IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'FleetIQDb')
BEGIN
    CREATE DATABASE FleetIQDb;
END
GO

USE FleetIQDb;
GO

-- 1. Roles
IF OBJECT_ID('dbo.Roles', 'U') IS NULL
CREATE TABLE dbo.Roles (
    RoleId INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(50) NOT NULL UNIQUE, -- SuperAdmin, FleetManager, MaintenanceManager, ClientOwner
    Description NVARCHAR(255) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 2. Clients
IF OBJECT_ID('dbo.Clients', 'U') IS NULL
CREATE TABLE dbo.Clients (
    ClientId INT IDENTITY(1,1) PRIMARY KEY,
    CompanyName NVARCHAR(150) NOT NULL,
    ContactPerson NVARCHAR(120) NOT NULL,
    Email NVARCHAR(150) NOT NULL UNIQUE,
    Phone NVARCHAR(30) NULL,
    City NVARCHAR(80) NULL,
    Country NVARCHAR(80) NOT NULL DEFAULT 'India',
    SubscriptionTier NVARCHAR(50) NOT NULL DEFAULT 'Enterprise',
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 3. Users
IF OBJECT_ID('dbo.Users', 'U') IS NULL
CREATE TABLE dbo.Users (
    UserId INT IDENTITY(1,1) PRIMARY KEY,
    FullName NVARCHAR(120) NOT NULL,
    Email NVARCHAR(150) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(255) NOT NULL,
    RoleId INT NOT NULL FOREIGN KEY REFERENCES dbo.Roles(RoleId),
    ClientId INT NULL FOREIGN KEY REFERENCES dbo.Clients(ClientId),
    IsActive BIT NOT NULL DEFAULT 1,
    LastLoginAt DATETIME2 NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO
CREATE INDEX IX_Users_RoleId ON dbo.Users(RoleId);
CREATE INDEX IX_Users_ClientId ON dbo.Users(ClientId);
GO

-- 4. Drivers
IF OBJECT_ID('dbo.Drivers', 'U') IS NULL
CREATE TABLE dbo.Drivers (
    DriverId INT IDENTITY(1,1) PRIMARY KEY,
    ClientId INT NULL FOREIGN KEY REFERENCES dbo.Clients(ClientId),
    FullName NVARCHAR(120) NOT NULL,
    LicenseNumber NVARCHAR(50) NOT NULL UNIQUE,
    Phone NVARCHAR(30) NULL,
    ExperienceYears INT NOT NULL DEFAULT 1,
    SafetyScore DECIMAL(5,2) NOT NULL DEFAULT 85.00,
    FuelEfficiencyScore DECIMAL(5,2) NOT NULL DEFAULT 80.00,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Active', -- Active, OnLeave, Suspended
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 5. Vehicles
IF OBJECT_ID('dbo.Vehicles', 'U') IS NULL
CREATE TABLE dbo.Vehicles (
    VehicleId INT IDENTITY(1,1) PRIMARY KEY,
    VehicleCode NVARCHAR(30) NOT NULL UNIQUE, -- e.g. VH-1001
    RegistrationNumber NVARCHAR(30) NOT NULL UNIQUE, -- e.g. TN 30 AB 1234
    ClientId INT NULL FOREIGN KEY REFERENCES dbo.Clients(ClientId),
    AssignedDriverId INT NULL FOREIGN KEY REFERENCES dbo.Drivers(DriverId),
    VehicleType NVARCHAR(50) NOT NULL, -- Truck, Van, Bike, Car, Bus
    Brand NVARCHAR(60) NOT NULL,
    Model NVARCHAR(60) NOT NULL,
    ManufacturingYear INT NOT NULL,
    FuelType NVARCHAR(30) NOT NULL, -- Diesel, Petrol, Electric, CNG, Hybrid
    EngineCapacityCc INT NOT NULL,
    CurrentOdometerKm DECIMAL(12,2) NOT NULL DEFAULT 0,
    ExpectedMileageKmPerL DECIMAL(6,2) NOT NULL,
    VehicleStatus NVARCHAR(40) NOT NULL DEFAULT 'Active', -- Active, Inactive, UnderMaintenance, AtRisk
    LastServiceDate DATE NULL,
    NextServiceDate DATE NULL,
    CurrentLatitude DECIMAL(9,6) NULL,
    CurrentLongitude DECIMAL(9,6) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO
CREATE INDEX IX_Vehicles_ClientId ON dbo.Vehicles(ClientId);
CREATE INDEX IX_Vehicles_Status ON dbo.Vehicles(VehicleStatus);
GO

-- 6. Trips
IF OBJECT_ID('dbo.Trips', 'U') IS NULL
CREATE TABLE dbo.Trips (
    TripId INT IDENTITY(1,1) PRIMARY KEY,
    VehicleId INT NOT NULL FOREIGN KEY REFERENCES dbo.Vehicles(VehicleId) ON DELETE CASCADE,
    DriverId INT NULL FOREIGN KEY REFERENCES dbo.Drivers(DriverId),
    TripDate DATE NOT NULL,
    StartLocation NVARCHAR(120) NOT NULL,
    EndLocation NVARCHAR(120) NOT NULL,
    StartLat DECIMAL(9,6) NOT NULL,
    StartLng DECIMAL(9,6) NOT NULL,
    EndLat DECIMAL(9,6) NOT NULL,
    EndLng DECIMAL(9,6) NOT NULL,
    DistanceKm DECIMAL(10,2) NOT NULL,
    DurationMinutes INT NOT NULL,
    IdleDurationMinutes INT NOT NULL DEFAULT 0,
    AverageSpeedKmh DECIMAL(6,2) NOT NULL,
    MaxSpeedKmh DECIMAL(6,2) NOT NULL,
    RouteEfficiencyPct DECIMAL(5,2) NOT NULL DEFAULT 85.00,
    IsSimulated BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO
CREATE INDEX IX_Trips_VehicleId_TripDate ON dbo.Trips(VehicleId, TripDate);
GO

-- 7. FuelRecords
IF OBJECT_ID('dbo.FuelRecords', 'U') IS NULL
CREATE TABLE dbo.FuelRecords (
    FuelRecordId INT IDENTITY(1,1) PRIMARY KEY,
    VehicleId INT NOT NULL FOREIGN KEY REFERENCES dbo.Vehicles(VehicleId) ON DELETE CASCADE,
    RecordDate DATE NOT NULL,
    DistanceKm DECIMAL(10,2) NOT NULL,
    FuelConsumedLiters DECIMAL(10,2) NOT NULL,
    FuelCostInr DECIMAL(12,2) NOT NULL,
    ActualMileageKmPerL DECIMAL(8,2) NOT NULL,
    ExpectedMileageKmPerL DECIMAL(8,2) NOT NULL,
    IdleDurationMinutes INT NOT NULL DEFAULT 0,
    IdleFuelLiters DECIMAL(8,2) NOT NULL DEFAULT 0,
    OdometerKm DECIMAL(12,2) NOT NULL,
    IsAnomaly BIT NOT NULL DEFAULT 0,
    AnomalyScore DECIMAL(6,4) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO
CREATE INDEX IX_FuelRecords_VehicleId_RecordDate ON dbo.FuelRecords(VehicleId, RecordDate);
GO

-- 8. VehicleSensorRecords
IF OBJECT_ID('dbo.VehicleSensorRecords', 'U') IS NULL
CREATE TABLE dbo.VehicleSensorRecords (
    SensorRecordId INT IDENTITY(1,1) PRIMARY KEY,
    VehicleId INT NOT NULL FOREIGN KEY REFERENCES dbo.Vehicles(VehicleId) ON DELETE CASCADE,
    RecordedAt DATETIME2 NOT NULL,
    EngineTemperatureC DECIMAL(6,2) NOT NULL,
    BatteryVoltage DECIMAL(5,2) NOT NULL,
    EngineVibrationMmS DECIMAL(6,2) NOT NULL,
    OilConditionPct DECIMAL(5,2) NOT NULL,
    BrakeConditionPct DECIMAL(5,2) NOT NULL,
    TyrePressurePsi DECIMAL(6,2) NOT NULL,
    TyreWearPct DECIMAL(5,2) NOT NULL,
    OdometerKm DECIMAL(12,2) NOT NULL,
    IsSimulated BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO
CREATE INDEX IX_SensorRecords_VehicleId_RecordedAt ON dbo.VehicleSensorRecords(VehicleId, RecordedAt);
GO

-- 9. MaintenanceRecords
IF OBJECT_ID('dbo.MaintenanceRecords', 'U') IS NULL
CREATE TABLE dbo.MaintenanceRecords (
    MaintenanceRecordId INT IDENTITY(1,1) PRIMARY KEY,
    VehicleId INT NOT NULL FOREIGN KEY REFERENCES dbo.Vehicles(VehicleId) ON DELETE CASCADE,
    ServiceDate DATE NOT NULL,
    Category NVARCHAR(80) NOT NULL, -- Engine, Brake, Tyre, Battery, OilChange, GeneralService
    Description NVARCHAR(500) NOT NULL,
    CostInr DECIMAL(12,2) NOT NULL,
    OdometerAtServiceKm DECIMAL(12,2) NOT NULL,
    ServiceProvider NVARCHAR(120) NULL,
    WasPreventive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO
CREATE INDEX IX_MaintenanceRecords_VehicleId ON dbo.MaintenanceRecords(VehicleId, ServiceDate);
GO

-- 10. MaintenancePredictions
IF OBJECT_ID('dbo.MaintenancePredictions', 'U') IS NULL
CREATE TABLE dbo.MaintenancePredictions (
    PredictionId INT IDENTITY(1,1) PRIMARY KEY,
    VehicleId INT NOT NULL FOREIGN KEY REFERENCES dbo.Vehicles(VehicleId) ON DELETE CASCADE,
    PredictedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    HealthScore DECIMAL(5,2) NOT NULL, -- 0 to 100
    RiskLevel NVARCHAR(20) NOT NULL, -- LOW, MEDIUM, HIGH, CRITICAL
    PredictedCategory NVARCHAR(80) NOT NULL,
    RecommendedInspectionDate DATE NOT NULL,
    EstimatedCostInr DECIMAL(12,2) NOT NULL,
    ConfidencePct DECIMAL(5,2) NOT NULL,
    SupportingDataJson NVARCHAR(MAX) NOT NULL,
    Explanation NVARCHAR(1000) NOT NULL,
    IsDemonstrationModel BIT NOT NULL DEFAULT 1
);
GO
CREATE INDEX IX_MaintenancePredictions_VehicleId ON dbo.MaintenancePredictions(VehicleId);
GO

-- 11. DriverBehaviourRecords
IF OBJECT_ID('dbo.DriverBehaviourRecords', 'U') IS NULL
CREATE TABLE dbo.DriverBehaviourRecords (
    BehaviourRecordId INT IDENTITY(1,1) PRIMARY KEY,
    DriverId INT NOT NULL FOREIGN KEY REFERENCES dbo.Drivers(DriverId) ON DELETE CASCADE,
    VehicleId INT NOT NULL FOREIGN KEY REFERENCES dbo.Vehicles(VehicleId),
    RecordDate DATE NOT NULL,
    OverspeedingEvents INT NOT NULL DEFAULT 0,
    HarshBrakingCount INT NOT NULL DEFAULT 0,
    RapidAccelerationCount INT NOT NULL DEFAULT 0,
    ExcessiveIdlingMinutes INT NOT NULL DEFAULT 0,
    DistanceKm DECIMAL(10,2) NOT NULL,
    DrivingHours DECIMAL(6,2) NOT NULL,
    SafetyScore DECIMAL(5,2) NOT NULL,
    FuelEfficiencyScore DECIMAL(5,2) NOT NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO
CREATE INDEX IX_DriverBehaviour_DriverId_Date ON dbo.DriverBehaviourRecords(DriverId, RecordDate);
GO

-- 12. Recommendations
IF OBJECT_ID('dbo.Recommendations', 'U') IS NULL
CREATE TABLE dbo.Recommendations (
    RecommendationId INT IDENTITY(1,1) PRIMARY KEY,
    VehicleId INT NOT NULL FOREIGN KEY REFERENCES dbo.Vehicles(VehicleId) ON DELETE CASCADE,
    Category NVARCHAR(60) NOT NULL, -- Fuel, Maintenance, Driver, Cost, Tyre, Battery
    ProblemDetected NVARCHAR(300) NOT NULL,
    PossibleReasons NVARCHAR(600) NOT NULL,
    SupportingData NVARCHAR(1000) NOT NULL,
    RiskLevel NVARCHAR(20) NOT NULL, -- LOW, MEDIUM, HIGH, CRITICAL
    RecommendedSolution NVARCHAR(600) NOT NULL,
    EstimatedCostInr DECIMAL(12,2) NOT NULL,
    PotentialMonthlySavingsInr DECIMAL(12,2) NOT NULL,
    Priority NVARCHAR(20) NOT NULL, -- LOW, MEDIUM, HIGH, CRITICAL
    ConfidenceScorePct DECIMAL(5,2) NOT NULL,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Open', -- Open, InProgress, Resolved, Dismissed
    GeneratedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO
CREATE INDEX IX_Recommendations_VehicleId_Priority ON dbo.Recommendations(VehicleId, Priority);
GO

-- 13. Alerts
IF OBJECT_ID('dbo.Alerts', 'U') IS NULL
CREATE TABLE dbo.Alerts (
    AlertId INT IDENTITY(1,1) PRIMARY KEY,
    VehicleId INT NOT NULL FOREIGN KEY REFERENCES dbo.Vehicles(VehicleId) ON DELETE CASCADE,
    DriverId INT NULL FOREIGN KEY REFERENCES dbo.Drivers(DriverId),
    AlertType NVARCHAR(60) NOT NULL, -- AbnormalFuel, LowMileage, HighEngineTemp, BatteryHealth, UpcomingService, MaintenanceRisk, Overspeeding, CostSpike
    Priority NVARCHAR(20) NOT NULL, -- LOW, MEDIUM, HIGH, CRITICAL
    Title NVARCHAR(200) NOT NULL,
    Message NVARCHAR(800) NOT NULL,
    IsRead BIT NOT NULL DEFAULT 0,
    IsResolved BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    ResolvedAt DATETIME2 NULL
);
GO
CREATE INDEX IX_Alerts_IsResolved_Priority ON dbo.Alerts(IsResolved, Priority);
GO

-- 14. VehicleCosts
IF OBJECT_ID('dbo.VehicleCosts', 'U') IS NULL
CREATE TABLE dbo.VehicleCosts (
    VehicleCostId INT IDENTITY(1,1) PRIMARY KEY,
    VehicleId INT NOT NULL FOREIGN KEY REFERENCES dbo.Vehicles(VehicleId) ON DELETE CASCADE,
    CostMonth DATE NOT NULL, -- First day of month
    FuelCostInr DECIMAL(12,2) NOT NULL,
    MaintenanceCostInr DECIMAL(12,2) NOT NULL,
    OtherCostInr DECIMAL(12,2) NOT NULL DEFAULT 0,
    TotalDistanceKm DECIMAL(12,2) NOT NULL,
    CostPerKmInr DECIMAL(8,2) NOT NULL,
    PotentialSavingsInr DECIMAL(12,2) NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO
CREATE INDEX IX_VehicleCosts_VehicleId_Month ON dbo.VehicleCosts(VehicleId, CostMonth);
GO

-- 15. DataImportHistory
IF OBJECT_ID('dbo.DataImportHistory', 'U') IS NULL
CREATE TABLE dbo.DataImportHistory (
    ImportId INT IDENTITY(1,1) PRIMARY KEY,
    FileName NVARCHAR(255) NOT NULL,
    FileType NVARCHAR(20) NOT NULL, -- CSV, XLSX
    UploadedByUserId INT NULL FOREIGN KEY REFERENCES dbo.Users(UserId),
    TotalRows INT NOT NULL,
    ValidRows INT NOT NULL,
    InvalidRows INT NOT NULL,
    Status NVARCHAR(30) NOT NULL, -- Completed, CompletedWithWarnings, Failed
    ValidationSummary NVARCHAR(MAX) NULL,
    ImportedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- Seed Roles
IF NOT EXISTS (SELECT 1 FROM dbo.Roles)
BEGIN
    INSERT INTO dbo.Roles (Name, Description) VALUES
    ('SuperAdmin', 'Full platform administration across all clients and configurations'),
    ('FleetManager', 'Operations, vehicles, fuel analytics, drivers, routes, and data import'),
    ('MaintenanceManager', 'Predictive maintenance, health scores, tyre/battery monitoring, and service schedules'),
    ('ClientOwner', 'Business overview, cost optimization, AI recommendations, and executive PDF reports');
END
GO
