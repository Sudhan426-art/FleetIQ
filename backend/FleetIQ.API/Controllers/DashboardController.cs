using FleetIQ.API.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FleetIQ.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class DashboardController : ControllerBase
{
    private readonly FleetDbContext _db;

    public DashboardController(FleetDbContext db)
    {
        _db = db;
    }

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary(
        [FromQuery] DateTime? startDate,
        [FromQuery] DateTime? endDate,
        [FromQuery] int? vehicleId,
        [FromQuery] string? category)
    {
        var vehiclesQuery = _db.Vehicles.Include(v => v.AssignedDriver).AsQueryable();
        if (vehicleId.HasValue)
            vehiclesQuery = vehiclesQuery.Where(v => v.VehicleId == vehicleId.Value);
        if (!string.IsNullOrWhiteSpace(category) && category != "All")
            vehiclesQuery = vehiclesQuery.Where(v => v.VehicleType == category);

        var vehicles = await vehiclesQuery.ToListAsync();
        var vehicleIds = vehicles.Select(v => v.VehicleId).ToHashSet();

        var start = startDate ?? DateTime.UtcNow.Date.AddDays(-80);
        var end = endDate ?? DateTime.UtcNow.Date.AddDays(1);

        var fuelRecords = await _db.FuelRecords
            .Where(f => vehicleIds.Contains(f.VehicleId) && f.RecordDate >= start && f.RecordDate <= end)
            .ToListAsync();

        var maintRecords = await _db.MaintenanceRecords
            .Where(m => vehicleIds.Contains(m.VehicleId) && m.ServiceDate >= start && m.ServiceDate <= end)
            .ToListAsync();

        var predictions = await _db.MaintenancePredictions
            .Where(p => vehicleIds.Contains(p.VehicleId))
            .ToListAsync();

        var recommendations = await _db.Recommendations
            .Where(r => vehicleIds.Contains(r.VehicleId) && r.Status == "Open")
            .ToListAsync();

        var trips = await _db.Trips
            .Where(t => vehicleIds.Contains(t.VehicleId) && t.TripDate >= start && t.TripDate <= end)
            .ToListAsync();

        var driverBehaviours = await _db.DriverBehaviourRecords
            .Include(b => b.Driver)
            .Where(b => vehicleIds.Contains(b.VehicleId) && b.RecordDate >= start && b.RecordDate <= end)
            .ToListAsync();

        var totalFuelLiters = fuelRecords.Sum(f => f.FuelConsumedLiters);
        var totalDistKm = fuelRecords.Sum(f => f.DistanceKm);
        var avgFuelEff = totalFuelLiters > 0 ? Math.Round(totalDistKm / totalFuelLiters, 2) : 0m;
        var totalMaintCost = maintRecords.Sum(m => m.CostInr);
        var predictedMaintCost = predictions.Where(p => p.RiskLevel != "LOW").Sum(p => p.EstimatedCostInr);
        var potentialMonthlySavings = recommendations.Sum(r => r.PotentialMonthlySavingsInr);

        // Chart 1: Fuel consumption trends (grouped by date)
        var fuelTrends = fuelRecords
            .GroupBy(f => f.RecordDate.Date)
            .OrderBy(g => g.Key)
            .Select(g => new
            {
                date = g.Key.ToString("MMM dd"),
                fuelLiters = Math.Round(g.Sum(x => x.FuelConsumedLiters), 1),
                fuelCost = Math.Round(g.Sum(x => x.FuelCostInr), 0),
                distanceKm = Math.Round(g.Sum(x => x.DistanceKm), 0),
            })
            .TakeLast(30)
            .ToList();

        // Chart 2: Vehicle mileage comparison (Expected vs Actual)
        var mileageComparison = vehicles.Select(v =>
        {
            var vf = fuelRecords.Where(f => f.VehicleId == v.VehicleId).ToList();
            var actual = vf.Any() ? Math.Round(vf.Average(x => x.ActualMileageKmPerL), 2) : v.ExpectedMileageKmPerL;
            return new
            {
                vehicle = v.RegistrationNumber,
                vehicleCode = v.VehicleCode,
                expected = v.ExpectedMileageKmPerL,
                actual,
            };
        }).ToList();

        // Chart 3: Monthly maintenance expenses
        var monthlyMaintenance = maintRecords
            .GroupBy(m => new { m.ServiceDate.Year, m.ServiceDate.Month })
            .OrderBy(g => g.Key.Year).ThenBy(g => g.Key.Month)
            .Select(g => new
            {
                month = new DateTime(g.Key.Year, g.Key.Month, 1).ToString("MMM yyyy"),
                cost = Math.Round(g.Sum(x => x.CostInr), 0),
                count = g.Count(),
            })
            .ToList();

        // Chart 4: Vehicle health distribution
        var healthDistribution = new[]
        {
            new { name = "Healthy (80-100)", value = predictions.Count(p => p.HealthScore >= 80), color = "#10b981" },
            new { name = "Moderate (60-79)", value = predictions.Count(p => p.HealthScore >= 60 && p.HealthScore < 80), color = "#f59e0b" },
            new { name = "At Risk (40-59)", value = predictions.Count(p => p.HealthScore >= 40 && p.HealthScore < 60), color = "#f97316" },
            new { name = "Critical (<40)", value = predictions.Count(p => p.HealthScore < 40), color = "#ef4444" },
        };

        // Chart 5: Vehicle utilization rate
        var utilizationRate = vehicles.Select(v =>
        {
            var vt = trips.Where(t => t.VehicleId == v.VehicleId).ToList();
            var activeDays = vt.Select(t => t.TripDate.Date).Distinct().Count();
            var utilPct = Math.Min(100, Math.Round((decimal)activeDays / 20m * 100m, 1));
            return new
            {
                vehicle = v.RegistrationNumber,
                utilizationPct = utilPct,
                distanceKm = Math.Round(vt.Sum(t => t.DistanceKm), 0),
            };
        }).OrderByDescending(x => x.utilizationPct).ToList();

        // Chart 6: Driver performance analytics
        var driverAnalytics = driverBehaviours
            .GroupBy(b => new { b.DriverId, Name = b.Driver?.FullName ?? "Driver" })
            .Select(g => new
            {
                driver = g.Key.Name,
                safetyScore = Math.Round(g.Average(x => x.SafetyScore), 1),
                fuelScore = Math.Round(g.Average(x => x.FuelEfficiencyScore), 1),
                harshBraking = g.Sum(x => x.HarshBrakingCount),
            })
            .OrderByDescending(x => x.safetyScore)
            .Take(8)
            .ToList();

        // Chart 7: AI risk prediction overview
        var riskOverview = new[]
        {
            new { risk = "LOW", count = predictions.Count(p => p.RiskLevel == "LOW") },
            new { risk = "MEDIUM", count = predictions.Count(p => p.RiskLevel == "MEDIUM") },
            new { risk = "HIGH", count = predictions.Count(p => p.RiskLevel == "HIGH") },
            new { risk = "CRITICAL", count = predictions.Count(p => p.RiskLevel == "CRITICAL") },
        };

        return Ok(new
        {
            kpis = new
            {
                totalVehicles = vehicles.Count,
                activeVehicles = vehicles.Count(v => v.VehicleStatus == "Active"),
                inactiveVehicles = vehicles.Count(v => v.VehicleStatus == "Inactive"),
                underMaintenanceVehicles = vehicles.Count(v => v.VehicleStatus == "UnderMaintenance"),
                vehiclesAtRisk = vehicles.Count(v => v.VehicleStatus == "AtRisk") + predictions.Count(p => p.RiskLevel is "HIGH" or "CRITICAL" && vehicles.Any(v => v.VehicleId == p.VehicleId && v.VehicleStatus != "AtRisk")),
                totalFuelConsumptionLiters = Math.Round(totalFuelLiters, 1),
                averageFuelEfficiencyKmPerL = avgFuelEff,
                totalMaintenanceCostInr = Math.Round(totalMaintCost, 0),
                predictedMaintenanceCostInr = Math.Round(predictedMaintCost, 0),
                potentialMonthlySavingsInr = Math.Round(potentialMonthlySavings, 0),
            },
            charts = new
            {
                fuelTrends,
                mileageComparison,
                monthlyMaintenance,
                healthDistribution,
                utilizationRate,
                driverAnalytics,
                riskOverview,
            },
        });
    }
}
