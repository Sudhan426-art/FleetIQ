using FleetIQ.API.Data;
using FleetIQ.API.Models;
using FleetIQ.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FleetIQ.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class RecommendationsController : ControllerBase
{
    private readonly FleetDbContext _db;
    private readonly AiClientService _ai;

    public RecommendationsController(FleetDbContext db, AiClientService ai)
    {
        _db = db;
        _ai = ai;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? priority, [FromQuery] string? status)
    {
        var query = _db.Recommendations.Include(r => r.Vehicle).AsQueryable();
        if (!string.IsNullOrWhiteSpace(priority) && priority != "All")
            query = query.Where(r => r.Priority == priority);
        if (!string.IsNullOrWhiteSpace(status) && status != "All")
            query = query.Where(r => r.Status == status);

        var items = await query
            .OrderByDescending(r => r.Priority == "CRITICAL" ? 4 : r.Priority == "HIGH" ? 3 : r.Priority == "MEDIUM" ? 2 : 1)
            .ThenByDescending(r => r.PotentialMonthlySavingsInr)
            .Select(r => new
            {
                r.RecommendationId,
                r.VehicleId,
                vehicleCode = r.Vehicle != null ? r.Vehicle.VehicleCode : "",
                registrationNumber = r.Vehicle != null ? r.Vehicle.RegistrationNumber : "",
                vehicleType = r.Vehicle != null ? r.Vehicle.VehicleType : "",
                r.Category,
                r.ProblemDetected,
                r.PossibleReasons,
                r.SupportingData,
                r.RiskLevel,
                r.RecommendedSolution,
                r.EstimatedCostInr,
                r.PotentialMonthlySavingsInr,
                r.Priority,
                r.ConfidenceScorePct,
                r.Status,
                r.GeneratedAt,
            })
            .ToListAsync();

        return Ok(items);
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] StatusUpdateDto dto)
    {
        var rec = await _db.Recommendations.FindAsync(id);
        if (rec == null) return NotFound();
        rec.Status = dto.Status;
        await _db.SaveChangesAsync();
        return Ok(rec);
    }

    public record StatusUpdateDto(string Status);
    public record AskDto(string Question);

    [HttpPost("ask")]
    public async Task<IActionResult> AskAi([FromBody] AskDto dto)
    {
        var snapshot = await BuildFleetSnapshotAsync();
        var aiResp = await _ai.AskQaAsync(dto.Question, snapshot);
        if (aiResp == null)
        {
            return Ok(new
            {
                answer = "AI service is currently offline. Based on local records, check the Recommendations and Predictive Maintenance pages for high-priority vehicles.",
                grounded_vehicles = Array.Empty<string>(),
            });
        }
        return Ok(aiResp);
    }

    [HttpPost("generate")]
    public async Task<IActionResult> RegenerateFromMl()
    {
        var snapshot = await BuildFleetSnapshotAsync();
        var aiResp = await _ai.GenerateFleetRecommendationsAsync(snapshot);
        if (aiResp == null)
            return StatusCode(503, new { message = "AI/ML service unavailable." });
        return Ok(aiResp);
    }

    private async Task<List<object>> BuildFleetSnapshotAsync()
    {
        var vehicles = await _db.Vehicles.Include(v => v.AssignedDriver).ToListAsync();
        var fuel = await _db.FuelRecords.ToListAsync();
        var sensors = await _db.VehicleSensorRecords.ToListAsync();
        var costs = await _db.VehicleCosts.ToListAsync();
        var behaviour = await _db.DriverBehaviourRecords.ToListAsync();

        var snapshot = new List<object>();
        foreach (var v in vehicles)
        {
            var vf = fuel.Where(f => f.VehicleId == v.VehicleId).OrderByDescending(f => f.RecordDate).Take(20).ToList();
            var vs = sensors.Where(s => s.VehicleId == v.VehicleId).OrderByDescending(s => s.RecordedAt).FirstOrDefault();
            var vc = costs.FirstOrDefault(c => c.VehicleId == v.VehicleId);
            var vb = behaviour.Where(b => b.VehicleId == v.VehicleId).OrderByDescending(b => b.RecordDate).Take(20).ToList();
            var nominalPsi = v.VehicleType is "Bike" or "Car" ? 32m : v.VehicleType == "Van" ? 55m : 95m;
            var tyreDev = vs != null ? (double)Math.Round((vs.TyrePressurePsi - nominalPsi) / nominalPsi * 100m, 1) : 0.0;

            snapshot.Add(new
            {
                vehicle_id = v.VehicleId,
                vehicle_code = v.VehicleCode,
                registration_number = v.RegistrationNumber,
                vehicle_type = v.VehicleType,
                driver_name = v.AssignedDriver?.FullName ?? "Unassigned",
                expected_mileage_km_per_l = (double)v.ExpectedMileageKmPerL,
                actual_mileage_km_per_l = vf.Any() ? (double)Math.Round(vf.Average(x => x.ActualMileageKmPerL), 2) : (double)v.ExpectedMileageKmPerL,
                monthly_fuel_cost_inr = (double)(vc?.FuelCostInr ?? 0m),
                monthly_maintenance_cost_inr = (double)(vc?.MaintenanceCostInr ?? 0m),
                engine_temperature_c = (double)(vs?.EngineTemperatureC ?? 90m),
                battery_voltage = (double)(vs?.BatteryVoltage ?? 12.8m),
                engine_vibration_mm_s = (double)(vs?.EngineVibrationMmS ?? 2.2m),
                oil_condition_pct = (double)(vs?.OilConditionPct ?? 80m),
                brake_condition_pct = (double)(vs?.BrakeConditionPct ?? 80m),
                tyre_pressure_dev_pct = tyreDev,
                idle_duration_minutes = vf.Any() ? (double)Math.Round(vf.Average(x => x.IdleDurationMinutes), 1) : 15.0,
                harsh_braking_count = vb.Any() ? (int)Math.Round(vb.Average(x => x.HarshBrakingCount)) : 1,
                odometer_km = (double)v.CurrentOdometerKm,
                days_since_last_service = v.LastServiceDate.HasValue ? Math.Max(1, (int)(DateTime.UtcNow.Date - v.LastServiceDate.Value).TotalDays) : 45,
                vehicle_age = Math.Max(1, DateTime.UtcNow.Year - v.ManufacturingYear),
            });
        }
        return snapshot;
    }
}
