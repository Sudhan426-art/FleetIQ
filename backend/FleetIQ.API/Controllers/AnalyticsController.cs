using FleetIQ.API.Data;
using FleetIQ.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FleetIQ.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class AnalyticsController : ControllerBase
{
    private readonly FleetDbContext _db;
    private readonly AiClientService _ai;

    public AnalyticsController(FleetDbContext db, AiClientService ai)
    {
        _db = db;
        _ai = ai;
    }

    [HttpGet("fuel")]
    public async Task<IActionResult> GetFuelAnalytics([FromQuery] int? vehicleId)
    {
        var vehicles = await _db.Vehicles.Include(v => v.AssignedDriver).ToListAsync();
        if (vehicleId.HasValue)
            vehicles = vehicles.Where(v => v.VehicleId == vehicleId.Value).ToList();

        var fuelRecords = await _db.FuelRecords.ToListAsync();
        var sensorRecords = await _db.VehicleSensorRecords.ToListAsync();
        var behaviourRecords = await _db.DriverBehaviourRecords.ToListAsync();

        var vehicleSummaries = new List<object>();
        foreach (var v in vehicles)
        {
            var vf = fuelRecords.Where(f => f.VehicleId == v.VehicleId).OrderByDescending(f => f.RecordDate).ToList();
            if (!vf.Any()) continue;

            var recent = vf.Take(20).ToList();
            var baseline = vf.Skip(20).ToList();
            var actualMileage = Math.Round(recent.Average(f => f.ActualMileageKmPerL), 2);
            var baselineMileage = baseline.Any() ? Math.Round(baseline.Average(f => f.ActualMileageKmPerL), 2) : v.ExpectedMileageKmPerL;
            var totalDist = vf.Sum(f => f.DistanceKm);
            var totalFuel = vf.Sum(f => f.FuelConsumedLiters);
            var totalCost = vf.Sum(f => f.FuelCostInr);
            var idleFuel = vf.Sum(f => f.IdleFuelLiters);
            var avgIdleMins = Math.Round(recent.Average(f => f.IdleDurationMinutes), 1);

            var latestSensor = sensorRecords.Where(s => s.VehicleId == v.VehicleId).OrderByDescending(s => s.RecordedAt).FirstOrDefault();
            var nominalPsi = v.VehicleType is "Bike" or "Car" ? 32m : v.VehicleType == "Van" ? 55m : 95m;
            var tyreDevPct = latestSensor != null ? Math.Round((latestSensor.TyrePressurePsi - nominalPsi) / nominalPsi * 100m, 1) : 0m;
            var recentHarsh = behaviourRecords.Where(b => b.VehicleId == v.VehicleId).OrderByDescending(b => b.RecordDate).Take(20).ToList();
            var avgHarsh = recentHarsh.Any() ? recentHarsh.Average(b => b.HarshBrakingCount) : 1.0;

            var aiResult = await _ai.AnalyzeFuelAsync(new
            {
                vehicle_code = v.VehicleCode,
                expected_mileage_km_per_l = (double)v.ExpectedMileageKmPerL,
                actual_mileage_km_per_l = (double)actualMileage,
                distance_km = (double)recent.Sum(f => f.DistanceKm),
                fuel_price_inr = 95.0,
                idle_duration_minutes = (double)avgIdleMins,
                tyre_pressure_dev_pct = (double)tyreDevPct,
                harsh_braking_count = avgHarsh,
                engine_temperature_c = (double)(latestSensor?.EngineTemperatureC ?? 90m),
                oil_condition_pct = (double)(latestSensor?.OilConditionPct ?? 80m),
                vehicle_age = Math.Max(1, DateTime.UtcNow.Year - v.ManufacturingYear),
                sample_days = Math.Max(1, recent.Count),
            });

            var lossPct = Math.Max(0m, Math.Round((1m - actualMileage / Math.Max(0.5m, v.ExpectedMileageKmPerL)) * 100m, 1));
            var isAnomaly = lossPct >= 15m;

            vehicleSummaries.Add(new
            {
                v.VehicleId,
                v.VehicleCode,
                v.RegistrationNumber,
                v.VehicleType,
                driverName = v.AssignedDriver?.FullName ?? "Unassigned",
                expectedMileage = v.ExpectedMileageKmPerL,
                historicalBaselineMileage = baselineMileage,
                actualMileage,
                fuelConsumedLiters = Math.Round(totalFuel, 1),
                distanceKm = Math.Round(totalDist, 1),
                fuelCostPerKm = totalDist > 0 ? Math.Round(totalCost / totalDist, 2) : 0m,
                idleFuelLiters = Math.Round(idleFuel, 1),
                avgIdleMinutesPerDay = avgIdleMins,
                efficiencyLossPct = lossPct,
                isAnomaly,
                aiAnalysis = aiResult,
            });
        }

        var trend = fuelRecords
            .Where(f => !vehicleId.HasValue || f.VehicleId == vehicleId.Value)
            .GroupBy(f => f.RecordDate.Date)
            .OrderBy(g => g.Key)
            .TakeLast(30)
            .Select(g => new
            {
                date = g.Key.ToString("MMM dd"),
                actualMileage = Math.Round(g.Average(x => x.ActualMileageKmPerL), 2),
                expectedMileage = Math.Round(g.Average(x => x.ExpectedMileageKmPerL), 2),
                fuelLiters = Math.Round(g.Sum(x => x.FuelConsumedLiters), 1),
                idleFuelLiters = Math.Round(g.Sum(x => x.IdleFuelLiters), 1),
            })
            .ToList();

        return Ok(new { vehicles = vehicleSummaries, trend });
    }

    [HttpGet("maintenance")]
    public async Task<IActionResult> GetPredictiveMaintenance()
    {
        var predictions = await _db.MaintenancePredictions
            .Include(p => p.Vehicle)
            .OrderBy(p => p.HealthScore)
            .ToListAsync();

        var sensors = await _db.VehicleSensorRecords
            .GroupBy(s => s.VehicleId)
            .Select(g => g.OrderByDescending(x => x.RecordedAt).First())
            .ToDictionaryAsync(s => s.VehicleId);

        var mlMetrics = await _ai.GetModelMetricsAsync();

        var items = predictions.Select(p =>
        {
            sensors.TryGetValue(p.VehicleId, out var s);
            return new
            {
                p.PredictionId,
                p.VehicleId,
                vehicleCode = p.Vehicle?.VehicleCode,
                registrationNumber = p.Vehicle?.RegistrationNumber,
                vehicleType = p.Vehicle?.VehicleType,
                odometerKm = p.Vehicle?.CurrentOdometerKm ?? 0,
                vehicleAgeYears = p.Vehicle != null ? Math.Max(1, DateTime.UtcNow.Year - p.Vehicle.ManufacturingYear) : 3,
                lastServiceDate = p.Vehicle?.LastServiceDate,
                p.HealthScore,
                p.RiskLevel,
                p.PredictedCategory,
                p.RecommendedInspectionDate,
                p.EstimatedCostInr,
                p.ConfidencePct,
                p.Explanation,
                p.IsDemonstrationModel,
                telemetry = s == null ? null : new
                {
                    s.EngineTemperatureC,
                    s.BatteryVoltage,
                    s.EngineVibrationMmS,
                    s.OilConditionPct,
                    s.BrakeConditionPct,
                    s.TyrePressurePsi,
                    s.TyreWearPct,
                },
            };
        });

        return Ok(new { predictions = items, mlMetrics });
    }

    [HttpGet("drivers")]
    public async Task<IActionResult> GetDriverBehaviour()
    {
        var drivers = await _db.Drivers.ToListAsync();
        var records = await _db.DriverBehaviourRecords.ToListAsync();

        var result = drivers.Select(d =>
        {
            var dr = records.Where(r => r.DriverId == d.DriverId).ToList();
            var safety = dr.Any() ? Math.Round(dr.Average(r => r.SafetyScore), 1) : d.SafetyScore;
            var fuelEff = dr.Any() ? Math.Round(dr.Average(r => r.FuelEfficiencyScore), 1) : d.FuelEfficiencyScore;
            var overspeed = dr.Sum(r => r.OverspeedingEvents);
            var harsh = dr.Sum(r => r.HarshBrakingCount);
            var rapidAccel = dr.Sum(r => r.RapidAccelerationCount);
            var idleMins = dr.Sum(r => r.ExcessiveIdlingMinutes);
            var dist = dr.Sum(r => r.DistanceKm);
            var hours = dr.Sum(r => r.DrivingHours);

            var alerts = new List<string>();
            if (harsh > 200) alerts.Add("Elevated harsh braking frequency");
            if (idleMins > 2200) alerts.Add("Excessive engine idling time");
            if (overspeed > 110) alerts.Add("Repeated overspeeding events");

            var rec = alerts.Any()
                ? "Enroll in eco-driving & defensive braking coaching; enforce 3-minute idle-stop policy."
                : "Maintain current driving standards; eligible for quarterly safe-fleet incentive.";

            return new
            {
                d.DriverId,
                d.FullName,
                d.LicenseNumber,
                d.ExperienceYears,
                d.Status,
                safetyScore = safety,
                fuelEfficiencyScore = fuelEff,
                overspeedingEvents = overspeed,
                harshBrakingCount = harsh,
                rapidAccelerationCount = rapidAccel,
                excessiveIdlingMinutes = idleMins,
                totalDistanceKm = Math.Round(dist, 0),
                totalDrivingHours = Math.Round(hours, 1),
                behaviourAlerts = alerts,
                recommendation = rec,
            };
        }).OrderByDescending(x => x.safetyScore).ToList();

        return Ok(result);
    }

    [HttpGet("costs")]
    public async Task<IActionResult> GetCostOptimization()
    {
        var vehicles = await _db.Vehicles.ToListAsync();
        var costs = await _db.VehicleCosts.ToListAsync();
        var recommendations = await _db.Recommendations.Where(r => r.Status == "Open").ToListAsync();

        var items = vehicles.Select(v =>
        {
            var vc = costs.FirstOrDefault(c => c.VehicleId == v.VehicleId);
            var monthlyFuel = vc?.FuelCostInr ?? 0m;
            var monthlyMaint = vc?.MaintenanceCostInr ?? 0m;
            var monthlyTotal = monthlyFuel + monthlyMaint + (vc?.OtherCostInr ?? 0m);
            var annualTotal = monthlyTotal * 12m;
            var recSavings = recommendations.Where(r => r.VehicleId == v.VehicleId).Sum(r => r.PotentialMonthlySavingsInr);
            var dist = vc?.TotalDistanceKm ?? 0m;
            var costPerKm = vc?.CostPerKmInr ?? 0m;

            var flags = new List<string>();
            if (costPerKm > 24m) flags.Add("Excessive operating cost/km");
            if (v.VehicleStatus == "Inactive" || dist < 900m) flags.Add("Underutilized asset");
            if (recSavings > 2500m) flags.Add("Poor mileage / high savings opportunity");

            return new
            {
                v.VehicleId,
                v.VehicleCode,
                v.RegistrationNumber,
                v.VehicleType,
                v.VehicleStatus,
                monthlyFuelCostInr = monthlyFuel,
                monthlyMaintenanceCostInr = monthlyMaint,
                monthlyOperatingCostInr = monthlyTotal,
                annualOperatingCostInr = annualTotal,
                costPerKmInr = costPerKm,
                monthlyDistanceKm = dist,
                estimatedMonthlySavingsInr = Math.Max(recSavings, vc?.PotentialSavingsInr ?? 0m),
                flags,
            };
        }).OrderByDescending(x => x.monthlyOperatingCostInr).ToList();

        var summary = new
        {
            totalMonthlyOperatingCostInr = items.Sum(i => i.monthlyOperatingCostInr),
            totalAnnualOperatingCostInr = items.Sum(i => i.annualOperatingCostInr),
            totalMonthlySavingsOpportunityInr = items.Sum(i => i.estimatedMonthlySavingsInr),
            unnecessaryExpenditureInr = Math.Round(items.Sum(i => i.estimatedMonthlySavingsInr) * 0.78m, 0),
        };

        return Ok(new { summary, vehicles = items });
    }

    [HttpGet("routes")]
    public async Task<IActionResult> GetRoutesAndUtilization()
    {
        var vehicles = await _db.Vehicles.Include(v => v.AssignedDriver).ToListAsync();
        var trips = await _db.Trips.OrderByDescending(t => t.TripDate).ToListAsync();

        var vehicleMap = vehicles.Select(v =>
        {
            var vt = trips.Where(t => t.VehicleId == v.VehicleId).ToList();
            var activeDays = vt.Select(t => t.TripDate.Date).Distinct().Count();
            var utilPct = Math.Min(100m, Math.Round((decimal)activeDays / 20m * 100m, 1));
            var avgRouteEff = vt.Any() ? Math.Round(vt.Average(t => t.RouteEfficiencyPct), 1) : 0m;
            return new
            {
                v.VehicleId,
                v.VehicleCode,
                v.RegistrationNumber,
                v.VehicleType,
                v.VehicleStatus,
                driverName = v.AssignedDriver?.FullName ?? "Unassigned",
                latitude = v.CurrentLatitude ?? 13.0827m,
                longitude = v.CurrentLongitude ?? 80.2707m,
                utilizationPct = utilPct,
                isIdleAsset = utilPct < 45m || v.VehicleStatus == "Inactive",
                totalTrips = vt.Count,
                totalDistanceKm = Math.Round(vt.Sum(t => t.DistanceKm), 1),
                avgRouteEfficiencyPct = avgRouteEff,
                isSimulatedTracking = true,
            };
        }).ToList();

        var recentTrips = trips.Take(60).Select(t => new
        {
            t.TripId,
            t.VehicleId,
            registrationNumber = vehicles.FirstOrDefault(v => v.VehicleId == t.VehicleId)?.RegistrationNumber ?? "",
            tripDate = t.TripDate.ToString("yyyy-MM-dd"),
            t.StartLocation,
            t.EndLocation,
            t.StartLat,
            t.StartLng,
            t.EndLat,
            t.EndLng,
            t.DistanceKm,
            t.DurationMinutes,
            t.IdleDurationMinutes,
            t.AverageSpeedKmh,
            t.RouteEfficiencyPct,
            t.IsSimulated,
        }).ToList();

        return Ok(new
        {
            note = "Simulated demonstration tracking data (no live hardware GPS feed connected).",
            vehicles = vehicleMap,
            recentTrips,
        });
    }

    [HttpGet("tyre-battery")]
    public async Task<IActionResult> GetTyreAndBattery()
    {
        var vehicles = await _db.Vehicles.ToListAsync();
        var sensors = await _db.VehicleSensorRecords.OrderByDescending(s => s.RecordedAt).ToListAsync();

        var items = vehicles.Select(v =>
        {
            var vs = sensors.Where(s => s.VehicleId == v.VehicleId).Take(10).ToList();
            var latest = vs.FirstOrDefault();
            var nominalPsi = v.VehicleType is "Bike" or "Car" ? 32m : v.VehicleType == "Van" ? 55m : 95m;
            var psi = latest?.TyrePressurePsi ?? nominalPsi;
            var wear = latest?.TyreWearPct ?? 25m;
            var batt = latest?.BatteryVoltage ?? 12.8m;
            var battHealth = Math.Clamp(Math.Round((batt - 11.0m) / 1.8m * 100m, 0), 15m, 100m);

            return new
            {
                v.VehicleId,
                v.VehicleCode,
                v.RegistrationNumber,
                v.VehicleType,
                tyre = new
                {
                    currentPsi = psi,
                    nominalPsi,
                    wearPct = wear,
                    status = psi < nominalPsi * 0.85m || wear >= 75m ? "AttentionRequired" : "Normal",
                    replacementPrediction = wear >= 75m ? "Within 15-30 days" : "6+ months",
                },
                battery = new
                {
                    voltage = batt,
                    healthPct = battHealth,
                    chargingPattern = batt >= 12.5m ? "Healthy Alternator Cycle" : "Undercharging / Cell Degradation",
                    status = batt < 12.0m ? "Critical" : batt < 12.4m ? "Warning" : "Healthy",
                    replacementPrediction = batt < 12.0m ? "Immediate (0-14 days)" : "6-12 months",
                },
            };
        }).ToList();

        return Ok(items);
    }

    [HttpGet("ml-metrics")]
    public async Task<IActionResult> GetMlMetrics()
    {
        var metrics = await _ai.GetModelMetricsAsync();
        if (metrics == null)
            return StatusCode(503, new { message = "Python AI/ML service is currently unreachable." });
        return Ok(metrics);
    }
}
