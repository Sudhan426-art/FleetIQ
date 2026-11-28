using System.Globalization;
using FleetIQ.API.Models;
using Microsoft.EntityFrameworkCore;

namespace FleetIQ.API.Data;

public static class DbInitializer
{
    public static async Task InitializeAsync(FleetDbContext db, ILogger logger)
    {
        await db.Database.EnsureCreatedAsync();

        if (await db.Roles.AnyAsync())
        {
            return;
        }

        var roles = new List<Role>
        {
            new() { Name = "SuperAdmin", Description = "Full platform administration across all clients and configurations" },
            new() { Name = "FleetManager", Description = "Operations, vehicles, fuel analytics, drivers, routes, and data import" },
            new() { Name = "MaintenanceManager", Description = "Predictive maintenance, health scores, tyre/battery monitoring, and service schedules" },
            new() { Name = "ClientOwner", Description = "Business overview, cost optimization, AI recommendations, and executive PDF reports" },
        };
        db.Roles.AddRange(roles);
        await db.SaveChangesAsync();

        var clients = new List<Client>
        {
            new() { CompanyName = "Apex Logistics India Pvt Ltd", ContactPerson = "Vikramaditya Rao", Email = "ops@apexlogistics.in", Phone = "+91 98401 11223", City = "Chennai", SubscriptionTier = "Enterprise" },
            new() { CompanyName = "Deccan Express Cargo", ContactPerson = "Ananya Kulkarni", Email = "fleet@deccanexpress.in", Phone = "+91 98204 55667", City = "Pune", SubscriptionTier = "Growth" },
        };
        db.Clients.AddRange(clients);
        await db.SaveChangesAsync();

        var roleMap = roles.ToDictionary(r => r.Name, r => r.RoleId);
        var defaultPwd = BCrypt.Net.BCrypt.HashPassword("FleetIQ@2026");

        var users = new List<User>
        {
            new() { FullName = "Arvind Narayanan", Email = "admin@fleetiq.ai", PasswordHash = defaultPwd, RoleId = roleMap["SuperAdmin"] },
            new() { FullName = "Priya Sundaram", Email = "fleet@fleetiq.ai", PasswordHash = defaultPwd, RoleId = roleMap["FleetManager"], ClientId = clients[0].ClientId },
            new() { FullName = "Karthikeyan M", Email = "maint@fleetiq.ai", PasswordHash = defaultPwd, RoleId = roleMap["MaintenanceManager"], ClientId = clients[0].ClientId },
            new() { FullName = "Vikramaditya Rao", Email = "client@fleetiq.ai", PasswordHash = defaultPwd, RoleId = roleMap["ClientOwner"], ClientId = clients[0].ClientId },
        };
        db.Users.AddRange(users);
        await db.SaveChangesAsync();

        var vehicleSpecs = new[]
        {
            new { Code="VH-1001", Reg="TN 30 AB 1234", Type="Truck", Brand="Tata", Model="Prima 5530.S", Year=2021, Fuel="Diesel", Cc=6700, Exp=4.5m, Odo=84200m, Driver="Rajesh Kumar", Lic="TN30-20160011", Status="AtRisk", Lat=11.6643m, Lng=78.1460m },
            new { Code="VH-1002", Reg="TN 30 CD 4521", Type="Bike", Brand="Bajaj", Model="Pulsar 150", Year=2022, Fuel="Petrol", Cc=149, Exp=45.0m, Odo=21400m, Driver="Karthik S", Lic="TN30-20190042", Status="AtRisk", Lat=13.0827m, Lng=80.2707m },
            new { Code="VH-1003", Reg="KA 01 MJ 7890", Type="Van", Brand="Force", Model="Traveller 3350", Year=2020, Fuel="Diesel", Cc=2596, Exp=11.5m, Odo=112500m, Driver="Suresh Babu", Lic="KA01-20150089", Status="UnderMaintenance", Lat=12.9716m, Lng=77.5946m },
            new { Code="VH-1004", Reg="MH 12 PQ 3344", Type="Truck", Brand="Ashok Leyland", Model="Boss 1415", Year=2019, Fuel="Diesel", Cc=5760, Exp=5.8m, Odo=148000m, Driver="Vikram Singh", Lic="MH12-20140033", Status="AtRisk", Lat=18.5204m, Lng=73.8567m },
            new { Code="VH-1005", Reg="TN 09 EF 9012", Type="Car", Brand="Maruti Suzuki", Model="Dzire Tour S", Year=2023, Fuel="CNG", Cc=1197, Exp=26.0m, Odo=32100m, Driver="Arun Prasad", Lic="TN09-20200077", Status="Active", Lat=13.0418m, Lng=80.2341m },
            new { Code="VH-1006", Reg="KA 05 GH 2211", Type="Bike", Brand="Honda", Model="Unicorn 160", Year=2023, Fuel="Petrol", Cc=162, Exp=48.0m, Odo=15800m, Driver="Manoj R", Lic="KA05-20210019", Status="Active", Lat=12.9141m, Lng=77.6101m },
            new { Code="VH-1007", Reg="DL 01 XY 6543", Type="Bus", Brand="Tata", Model="Starbus Ultra", Year=2020, Fuel="Diesel", Cc=4975, Exp=4.2m, Odo=135600m, Driver="Deepak Sharma", Lic="DL01-20130055", Status="AtRisk", Lat=28.6139m, Lng=77.2090m },
            new { Code="VH-1008", Reg="MH 04 KL 8877", Type="Van", Brand="Mahindra", Model="Supro Profit", Year=2022, Fuel="Diesel", Cc=909, Exp=19.5m, Odo=47300m, Driver="Nitin Patil", Lic="MH04-20180061", Status="Active", Lat=19.2183m, Lng=72.9781m },
            new { Code="VH-1009", Reg="TN 38 MN 5566", Type="Truck", Brand="BharatBenz", Model="1617R", Year=2021, Fuel="Diesel", Cc=3907, Exp=6.2m, Odo=91400m, Driver="Murugan V", Lic="TN38-20170024", Status="Active", Lat=11.0168m, Lng=76.9558m },
            new { Code="VH-1010", Reg="KA 03 RS 1122", Type="Car", Brand="Tata", Model="Tigor Xpres-T", Year=2024, Fuel="Diesel", Cc=1199, Exp=21.0m, Odo=18200m, Driver="Praveen K", Lic="KA03-20220015", Status="Active", Lat=12.9982m, Lng=77.6536m },
            new { Code="VH-1011", Reg="AP 09 TU 7788", Type="Van", Brand="Tata", Model="Winger Cargo", Year=2021, Fuel="Diesel", Cc=2179, Exp=13.0m, Odo=76500m, Driver="Ramesh Naidu", Lic="AP09-20160098", Status="Inactive", Lat=17.3850m, Lng=78.4867m },
            new { Code="VH-1012", Reg="TN 22 VW 4433", Type="Truck", Brand="Eicher", Model="Pro 2095XP", Year=2022, Fuel="Diesel", Cc=2960, Exp=7.5m, Odo=64300m, Driver="Senthil Nathan", Lic="TN22-20180044", Status="Active", Lat=12.9229m, Lng=80.1275m },
            new { Code="VH-1013", Reg="MH 14 ZA 9900", Type="Bike", Brand="TVS", Model="Apache RTR 160", Year=2021, Fuel="Petrol", Cc=159, Exp=44.0m, Odo=39800m, Driver="Rohit Deshmukh", Lic="MH14-20190082", Status="Active", Lat=18.6298m, Lng=73.7997m },
            new { Code="VH-1014", Reg="GJ 01 BC 3141", Type="Truck", Brand="Tata", Model="Signa 2823.K", Year=2020, Fuel="Diesel", Cc=5600, Exp=4.8m, Odo=122900m, Driver="Harish Patel", Lic="GJ01-20150071", Status="AtRisk", Lat=23.0225m, Lng=72.5714m },
            new { Code="VH-1015", Reg="TN 01 DE 2718", Type="Van", Brand="Maruti Suzuki", Model="Eeco Cargo", Year=2023, Fuel="CNG", Cc=1197, Exp=24.5m, Odo=28400m, Driver="Ganesh M", Lic="TN01-20200038", Status="Active", Lat=13.0674m, Lng=80.2376m },
        };

        var drivers = new List<Driver>();
        var rng = new Random(42);
        foreach (var s in vehicleSpecs)
        {
            drivers.Add(new Driver
            {
                ClientId = clients[0].ClientId,
                FullName = s.Driver,
                LicenseNumber = s.Lic,
                Phone = $"+91 98{rng.Next(10000000, 99999999)}",
                ExperienceYears = rng.Next(3, 14),
                SafetyScore = s.Code == "VH-1009" || s.Code == "VH-1004" ? 68m : rng.Next(78, 96),
                FuelEfficiencyScore = s.Code == "VH-1001" || s.Code == "VH-1002" || s.Code == "VH-1009" ? 64m : rng.Next(76, 95),
                Status = "Active",
            });
        }
        db.Drivers.AddRange(drivers);
        await db.SaveChangesAsync();

        var vehicles = new List<Vehicle>();
        for (int i = 0; i < vehicleSpecs.Length; i++)
        {
            var s = vehicleSpecs[i];
            var lastServiceDays = s.Status == "AtRisk" || s.Status == "UnderMaintenance" ? rng.Next(115, 195) : rng.Next(15, 75);
            vehicles.Add(new Vehicle
            {
                VehicleCode = s.Code,
                RegistrationNumber = s.Reg,
                ClientId = i < 10 ? clients[0].ClientId : clients[1].ClientId,
                AssignedDriverId = drivers[i].DriverId,
                VehicleType = s.Type,
                Brand = s.Brand,
                Model = s.Model,
                ManufacturingYear = s.Year,
                FuelType = s.Fuel,
                EngineCapacityCc = s.Cc,
                CurrentOdometerKm = s.Odo,
                ExpectedMileageKmPerL = s.Exp,
                VehicleStatus = s.Status,
                LastServiceDate = DateTime.UtcNow.Date.AddDays(-lastServiceDays),
                NextServiceDate = DateTime.UtcNow.Date.AddDays(180 - lastServiceDays),
                CurrentLatitude = s.Lat,
                CurrentLongitude = s.Lng,
            });
        }
        db.Vehicles.AddRange(vehicles);
        await db.SaveChangesAsync();

        var vehicleByCode = vehicles.ToDictionary(v => v.VehicleCode, v => v);

        // Load the 1,200 simulated records if present
        var csvCandidates = new[]
        {
            Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "..", "data", "fleetiq_simulated_operations_1200.csv"),
            Path.Combine(Directory.GetCurrentDirectory(), "..", "..", "data", "fleetiq_simulated_operations_1200.csv"),
            Path.Combine(Directory.GetCurrentDirectory(), "data", "fleetiq_simulated_operations_1200.csv"),
        };
        var csvPath = csvCandidates.FirstOrDefault(File.Exists);

        var fuelRecords = new List<FuelRecord>();
        var sensorRecords = new List<VehicleSensorRecord>();
        var behaviourRecords = new List<DriverBehaviourRecord>();
        var trips = new List<Trip>();
        var maintRecords = new List<MaintenanceRecord>();

        if (csvPath != null)
        {
            var lines = await File.ReadAllLinesAsync(csvPath);
            for (int i = 1; i < lines.Length; i++)
            {
                var cols = lines[i].Split(',');
                if (cols.Length < 13) continue;
                if (!vehicleByCode.TryGetValue(cols[0].Trim(), out var v)) continue;

                var recDate = DateTime.Parse(cols[2], CultureInfo.InvariantCulture);
                var dist = decimal.Parse(cols[3], CultureInfo.InvariantCulture);
                var fuel = decimal.Parse(cols[4], CultureInfo.InvariantCulture);
                var cost = decimal.Parse(cols[5], CultureInfo.InvariantCulture);
                var odo = decimal.Parse(cols[6], CultureInfo.InvariantCulture);
                var engTemp = decimal.Parse(cols[7], CultureInfo.InvariantCulture);
                var battV = decimal.Parse(cols[8], CultureInfo.InvariantCulture);
                var tyrePsi = decimal.Parse(cols[9], CultureInfo.InvariantCulture);
                var idleMin = int.Parse(cols[10], CultureInfo.InvariantCulture);
                var harsh = int.Parse(cols[11], CultureInfo.InvariantCulture);
                var maintNote = cols[12].Trim();

                var actualM = fuel > 0 ? Math.Round(dist / fuel, 2) : v.ExpectedMileageKmPerL;
                var lossPct = v.ExpectedMileageKmPerL > 0 ? (1m - actualM / v.ExpectedMileageKmPerL) * 100m : 0m;
                var isAnomaly = lossPct >= 16m;

                fuelRecords.Add(new FuelRecord
                {
                    VehicleId = v.VehicleId,
                    RecordDate = recDate,
                    DistanceKm = dist,
                    FuelConsumedLiters = fuel,
                    FuelCostInr = cost,
                    ActualMileageKmPerL = actualM,
                    ExpectedMileageKmPerL = v.ExpectedMileageKmPerL,
                    IdleDurationMinutes = idleMin,
                    IdleFuelLiters = Math.Round(idleMin * 0.015m, 2),
                    OdometerKm = odo,
                    IsAnomaly = isAnomaly,
                    AnomalyScore = isAnomaly ? Math.Round(lossPct / 100m, 4) : 0.05m,
                });

                var isRisky = v.VehicleStatus == "AtRisk" || v.VehicleStatus == "UnderMaintenance";
                sensorRecords.Add(new VehicleSensorRecord
                {
                    VehicleId = v.VehicleId,
                    RecordedAt = recDate.AddHours(14),
                    EngineTemperatureC = engTemp,
                    BatteryVoltage = battV,
                    EngineVibrationMmS = engTemp > 100 ? 4.9m : (isRisky ? 3.1m : 1.9m),
                    OilConditionPct = engTemp > 100 ? 34m : (isRisky ? 52m : 82m),
                    BrakeConditionPct = v.VehicleCode == "VH-1004" ? 36m : (harsh >= 5 ? 54m : 84m),
                    TyrePressurePsi = tyrePsi,
                    TyreWearPct = v.VehicleCode == "VH-1008" || v.VehicleCode == "VH-1013" ? 78m : 28m,
                    OdometerKm = odo,
                    IsSimulated = true,
                });

                if (v.AssignedDriverId.HasValue)
                {
                    var safety = Math.Max(40m, 96m - harsh * 4.5m - (v.VehicleCode == "VH-1009" ? 12m : 0m));
                    var fuelEff = Math.Max(38m, 95m - idleMin * 0.45m - harsh * 2.5m);
                    behaviourRecords.Add(new DriverBehaviourRecord
                    {
                        DriverId = v.AssignedDriverId.Value,
                        VehicleId = v.VehicleId,
                        RecordDate = recDate,
                        OverspeedingEvents = harsh >= 5 ? rng.Next(2, 6) : rng.Next(0, 2),
                        HarshBrakingCount = harsh,
                        RapidAccelerationCount = harsh >= 4 ? rng.Next(2, 7) : rng.Next(0, 3),
                        ExcessiveIdlingMinutes = idleMin,
                        DistanceKm = dist,
                        DrivingHours = Math.Round(dist / 38m, 2),
                        SafetyScore = Math.Round(safety, 1),
                        FuelEfficiencyScore = Math.Round(fuelEff, 1),
                    });
                }

                // Add trips for the last 20 days per vehicle
                if (recDate >= DateTime.UtcNow.Date.AddDays(-20))
                {
                    var startLat = v.CurrentLatitude ?? 13.08m;
                    var startLng = v.CurrentLongitude ?? 80.27m;
                    trips.Add(new Trip
                    {
                        VehicleId = v.VehicleId,
                        DriverId = v.AssignedDriverId,
                        TripDate = recDate,
                        StartLocation = $"{v.VehicleCode} Hub",
                        EndLocation = $"Zone {rng.Next(1, 9)} Delivery Point",
                        StartLat = startLat,
                        StartLng = startLng,
                        EndLat = startLat + (decimal)(rng.NextDouble() * 0.18 - 0.09),
                        EndLng = startLng + (decimal)(rng.NextDouble() * 0.18 - 0.09),
                        DistanceKm = dist,
                        DurationMinutes = (int)Math.Max(25, dist * 1.6m),
                        IdleDurationMinutes = idleMin,
                        AverageSpeedKmh = Math.Round((decimal)rng.Next(28, 56), 1),
                        MaxSpeedKmh = harsh >= 5 ? 92m : 68m,
                        RouteEfficiencyPct = idleMin > 35 ? 69m : 89m,
                        IsSimulated = true,
                    });
                }

                if (!string.Equals(maintNote, "None", StringComparison.OrdinalIgnoreCase))
                {
                    maintRecords.Add(new MaintenanceRecord
                    {
                        VehicleId = v.VehicleId,
                        ServiceDate = recDate,
                        Category = maintNote.Contains("Brake") ? "Brake" : maintNote.Contains("Tyre") ? "Tyre" : maintNote.Contains("Battery") ? "Battery" : "GeneralService",
                        Description = maintNote,
                        CostInr = rng.Next(1800, 9500),
                        OdometerAtServiceKm = odo,
                        ServiceProvider = "FleetIQ Authorized Service Center",
                        WasPreventive = true,
                    });
                }

                v.CurrentOdometerKm = Math.Max(v.CurrentOdometerKm, odo);
            }
            logger.LogInformation("Loaded {Count} simulated rows from {Path}", fuelRecords.Count, csvPath);
        }

        db.FuelRecords.AddRange(fuelRecords);
        db.VehicleSensorRecords.AddRange(sensorRecords);
        db.DriverBehaviourRecords.AddRange(behaviourRecords);
        db.Trips.AddRange(trips);
        db.MaintenanceRecords.AddRange(maintRecords);
        await db.SaveChangesAsync();

        // Seed MaintenancePredictions, Recommendations, Alerts, VehicleCosts, and ImportHistory
        var predictions = new List<MaintenancePrediction>();
        var recommendations = new List<Recommendation>();
        var alerts = new List<Alert>();
        var costs = new List<VehicleCost>();

        foreach (var v in vehicles)
        {
            var latestSensor = sensorRecords.Where(s => s.VehicleId == v.VehicleId).OrderByDescending(s => s.RecordedAt).FirstOrDefault();
            var recentFuel = fuelRecords.Where(f => f.VehicleId == v.VehicleId).OrderByDescending(f => f.RecordDate).Take(20).ToList();
            var avgActual = recentFuel.Any() ? recentFuel.Average(f => f.ActualMileageKmPerL) : v.ExpectedMileageKmPerL;
            var lossPct = v.ExpectedMileageKmPerL > 0 ? Math.Round((1m - avgActual / v.ExpectedMileageKmPerL) * 100m, 1) : 0m;

            string risk = "LOW";
            decimal health = 89m;
            string cat = "GeneralService";
            decimal estCost = 3200m;
            string explanation = "All key telemetry indicators are within normal operating thresholds.";

            if (v.VehicleCode == "VH-1003") { risk = "CRITICAL"; health = 38m; cat = "Engine"; estCost = 18500m; explanation = "Engine temperature sustained above 104°C with elevated vibration (4.9 mm/s) and oil degradation (34%)."; }
            else if (v.VehicleCode == "VH-1001") { risk = "HIGH"; health = 54m; cat = "Engine"; estCost = 11200m; explanation = "25% fuel efficiency drop combined with low tyre pressure and high idle duration."; }
            else if (v.VehicleCode == "VH-1002") { risk = "HIGH"; health = 61m; cat = "GeneralService"; estCost = 2400m; explanation = "Bike mileage dropped from 45 km/L to ~30 km/L; tyre pressure below baseline and elevated idling."; }
            else if (v.VehicleCode == "VH-1004") { risk = "HIGH"; health = 52m; cat = "Brake"; estCost = 9400m; explanation = "Brake condition degraded to 36% alongside frequent harsh braking events."; }
            else if (v.VehicleCode == "VH-1007") { risk = "HIGH"; health = 56m; cat = "Battery"; estCost = 7800m; explanation = "Battery voltage trending below 11.8V indicating cranking/charging risk."; }
            else if (v.VehicleCode == "VH-1014") { risk = "MEDIUM"; health = 67m; cat = "Tyre"; estCost = 8500m; explanation = "Fuel efficiency loss of ~24% with under-inflated tyres and high idle time."; }
            else if (v.VehicleCode == "VH-1008" || v.VehicleCode == "VH-1013") { risk = "MEDIUM"; health = 71m; cat = "Tyre"; estCost = 6200m; explanation = "Tyre wear at 78% and pressure below nominal target."; }

            predictions.Add(new MaintenancePrediction
            {
                VehicleId = v.VehicleId,
                HealthScore = health,
                RiskLevel = risk,
                PredictedCategory = cat,
                RecommendedInspectionDate = DateTime.UtcNow.Date.AddDays(risk == "CRITICAL" ? 2 : risk == "HIGH" ? 6 : risk == "MEDIUM" ? 15 : 40),
                EstimatedCostInr = estCost,
                ConfidencePct = risk == "LOW" ? 88m : 91.5m,
                SupportingDataJson = $"{{\"engineTempC\":{latestSensor?.EngineTemperatureC ?? 90m},\"batteryV\":{latestSensor?.BatteryVoltage ?? 12.8m},\"tyrePsi\":{latestSensor?.TyrePressurePsi ?? 32m}}}",
                Explanation = explanation + " (Demonstration ML model)",
                IsDemonstrationModel = true,
            });

            if (lossPct >= 15m)
            {
                var monthlyExtra = Math.Round(recentFuel.Sum(f => f.FuelCostInr) * (lossPct / 100m) * 1.4m, 0);
                recommendations.Add(new Recommendation
                {
                    VehicleId = v.VehicleId,
                    Category = "Fuel",
                    ProblemDetected = $"Fuel efficiency dropped by {lossPct}% ({avgActual:F1} vs expected {v.ExpectedMileageKmPerL:F1} km/L).",
                    PossibleReasons = "Increased idle time, under-inflated tyres, air filter restriction, or engine tuning requirement (inspection needed to confirm).",
                    SupportingData = $"20-day avg actual {avgActual:F1} km/L | Avg idle {recentFuel.Average(f => f.IdleDurationMinutes):F0} min/day | Latest tyre {latestSensor?.TyrePressurePsi ?? 30:F1} PSI",
                    RiskLevel = lossPct >= 22m ? "HIGH" : "MEDIUM",
                    RecommendedSolution = "Inspect tyre pressure, clean/replace air filter, reduce idle duration, and schedule engine diagnostics.",
                    EstimatedCostInr = 1800m,
                    PotentialMonthlySavingsInr = Math.Max(2200m, monthlyExtra),
                    Priority = lossPct >= 22m ? "HIGH" : "MEDIUM",
                    ConfidenceScorePct = 89.4m,
                });

                alerts.Add(new Alert
                {
                    VehicleId = v.VehicleId,
                    DriverId = v.AssignedDriverId,
                    AlertType = "AbnormalFuel",
                    Priority = lossPct >= 22m ? "HIGH" : "MEDIUM",
                    Title = $"Abnormal Fuel Drop on {v.RegistrationNumber}",
                    Message = $"Mileage dropped {lossPct}% below baseline ({avgActual:F1} vs {v.ExpectedMileageKmPerL:F1} km/L).",
                });
            }

            if (risk is "HIGH" or "CRITICAL")
            {
                recommendations.Add(new Recommendation
                {
                    VehicleId = v.VehicleId,
                    Category = cat,
                    ProblemDetected = $"{cat} maintenance risk flagged ({risk}) with Health Score {health}/100.",
                    PossibleReasons = explanation,
                    SupportingData = $"Engine {latestSensor?.EngineTemperatureC ?? 90m:F1}°C | Battery {latestSensor?.BatteryVoltage ?? 12.8m:F2}V | Brake {latestSensor?.BrakeConditionPct ?? 80m:F0}%",
                    RiskLevel = risk,
                    RecommendedSolution = $"Schedule preventive {cat} inspection before {DateTime.UtcNow.Date.AddDays(5):yyyy-MM-dd} to avoid breakdown.",
                    EstimatedCostInr = estCost,
                    PotentialMonthlySavingsInr = Math.Round(estCost * 1.4m, 0),
                    Priority = risk,
                    ConfidenceScorePct = 91.5m,
                });

                alerts.Add(new Alert
                {
                    VehicleId = v.VehicleId,
                    DriverId = v.AssignedDriverId,
                    AlertType = "MaintenanceRisk",
                    Priority = risk,
                    Title = $"{risk} {cat} Risk: {v.RegistrationNumber}",
                    Message = explanation,
                });
            }

            var vFuelCost = fuelRecords.Where(f => f.VehicleId == v.VehicleId).Sum(f => f.FuelCostInr);
            var vDist = fuelRecords.Where(f => f.VehicleId == v.VehicleId).Sum(f => f.DistanceKm);
            var vMaintCost = maintRecords.Where(m => m.VehicleId == v.VehicleId).Sum(m => m.CostInr);
            costs.Add(new VehicleCost
            {
                VehicleId = v.VehicleId,
                CostMonth = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1),
                FuelCostInr = Math.Round(vFuelCost / 2.6m, 2),
                MaintenanceCostInr = Math.Round(vMaintCost / 2.6m, 2),
                OtherCostInr = 1500m,
                TotalDistanceKm = Math.Round(vDist / 2.6m, 1),
                CostPerKmInr = vDist > 0 ? Math.Round((vFuelCost + vMaintCost) / vDist, 2) : 0m,
                PotentialSavingsInr = lossPct >= 15m ? 3200m : 650m,
            });
        }

        db.MaintenancePredictions.AddRange(predictions);
        db.Recommendations.AddRange(recommendations);
        db.Alerts.AddRange(alerts);
        db.VehicleCosts.AddRange(costs);
        db.DataImportHistory.Add(new DataImportHistory
        {
            FileName = "fleetiq_simulated_operations_1200.csv",
            FileType = "CSV",
            UploadedByUserId = users[0].UserId,
            TotalRows = fuelRecords.Count,
            ValidRows = fuelRecords.Count,
            InvalidRows = 0,
            Status = "Completed",
            ValidationSummary = "Initial simulated demonstration dataset (1,200 operational records across 15 vehicles).",
        });

        await db.SaveChangesAsync();
    }
}
