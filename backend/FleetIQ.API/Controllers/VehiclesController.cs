using FleetIQ.API.Data;
using FleetIQ.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FleetIQ.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class VehiclesController : ControllerBase
{
    private readonly FleetDbContext _db;

    public VehiclesController(FleetDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? search, [FromQuery] string? status, [FromQuery] string? type)
    {
        var query = _db.Vehicles
            .Include(v => v.AssignedDriver)
            .Include(v => v.Client)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(v =>
                v.RegistrationNumber.ToLower().Contains(s) ||
                v.VehicleCode.ToLower().Contains(s) ||
                v.Brand.ToLower().Contains(s) ||
                v.Model.ToLower().Contains(s));
        }
        if (!string.IsNullOrWhiteSpace(status) && status != "All")
            query = query.Where(v => v.VehicleStatus == status);
        if (!string.IsNullOrWhiteSpace(type) && type != "All")
            query = query.Where(v => v.VehicleType == type);

        var list = await query.OrderBy(v => v.VehicleCode).ToListAsync();
        var predictions = await _db.MaintenancePredictions.ToDictionaryAsync(p => p.VehicleId);

        var result = list.Select(v =>
        {
            predictions.TryGetValue(v.VehicleId, out var pred);
            return new
            {
                v.VehicleId,
                v.VehicleCode,
                v.RegistrationNumber,
                v.VehicleType,
                v.Brand,
                v.Model,
                v.ManufacturingYear,
                v.FuelType,
                v.EngineCapacityCc,
                v.CurrentOdometerKm,
                v.ExpectedMileageKmPerL,
                v.VehicleStatus,
                v.LastServiceDate,
                v.NextServiceDate,
                v.AssignedDriverId,
                driverName = v.AssignedDriver?.FullName ?? "Unassigned",
                clientName = v.Client?.CompanyName ?? "Global",
                healthScore = pred?.HealthScore ?? 85m,
                riskLevel = pred?.RiskLevel ?? "LOW",
            };
        });

        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var v = await _db.Vehicles
            .Include(x => x.AssignedDriver)
            .Include(x => x.Client)
            .FirstOrDefaultAsync(x => x.VehicleId == id);
        if (v == null) return NotFound();

        var fuelHistory = await _db.FuelRecords
            .Where(f => f.VehicleId == id)
            .OrderByDescending(f => f.RecordDate)
            .Take(30)
            .ToListAsync();

        var sensorHistory = await _db.VehicleSensorRecords
            .Where(s => s.VehicleId == id)
            .OrderByDescending(s => s.RecordedAt)
            .Take(20)
            .ToListAsync();

        var maintenanceHistory = await _db.MaintenanceRecords
            .Where(m => m.VehicleId == id)
            .OrderByDescending(m => m.ServiceDate)
            .ToListAsync();

        var prediction = await _db.MaintenancePredictions
            .FirstOrDefaultAsync(p => p.VehicleId == id);

        var recommendations = await _db.Recommendations
            .Where(r => r.VehicleId == id)
            .ToListAsync();

        return Ok(new
        {
            vehicle = new
            {
                v.VehicleId,
                v.VehicleCode,
                v.RegistrationNumber,
                v.VehicleType,
                v.Brand,
                v.Model,
                v.ManufacturingYear,
                v.FuelType,
                v.EngineCapacityCc,
                v.CurrentOdometerKm,
                v.ExpectedMileageKmPerL,
                v.VehicleStatus,
                v.LastServiceDate,
                v.NextServiceDate,
                v.AssignedDriverId,
                driverName = v.AssignedDriver?.FullName ?? "Unassigned",
                clientName = v.Client?.CompanyName ?? "Global",
            },
            prediction,
            recommendations,
            fuelHistory = fuelHistory.OrderBy(f => f.RecordDate),
            sensorHistory = sensorHistory.OrderBy(s => s.RecordedAt),
            maintenanceHistory,
        });
    }

    public record VehicleUpsertDto(
        string VehicleCode,
        string RegistrationNumber,
        string VehicleType,
        string Brand,
        string Model,
        int ManufacturingYear,
        string FuelType,
        int EngineCapacityCc,
        decimal CurrentOdometerKm,
        decimal ExpectedMileageKmPerL,
        int? AssignedDriverId,
        string VehicleStatus,
        DateTime? LastServiceDate,
        DateTime? NextServiceDate);

    [Authorize(Roles = "SuperAdmin,FleetManager")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] VehicleUpsertDto dto)
    {
        if (await _db.Vehicles.AnyAsync(v => v.RegistrationNumber == dto.RegistrationNumber || v.VehicleCode == dto.VehicleCode))
            return Conflict(new { message = "Vehicle code or registration number already exists." });

        var entity = new Vehicle
        {
            VehicleCode = dto.VehicleCode,
            RegistrationNumber = dto.RegistrationNumber,
            VehicleType = dto.VehicleType,
            Brand = dto.Brand,
            Model = dto.Model,
            ManufacturingYear = dto.ManufacturingYear,
            FuelType = dto.FuelType,
            EngineCapacityCc = dto.EngineCapacityCc,
            CurrentOdometerKm = dto.CurrentOdometerKm,
            ExpectedMileageKmPerL = dto.ExpectedMileageKmPerL,
            AssignedDriverId = dto.AssignedDriverId,
            VehicleStatus = dto.VehicleStatus,
            LastServiceDate = dto.LastServiceDate,
            NextServiceDate = dto.NextServiceDate,
        };
        _db.Vehicles.Add(entity);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = entity.VehicleId }, entity);
    }

    [Authorize(Roles = "SuperAdmin,FleetManager,MaintenanceManager")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] VehicleUpsertDto dto)
    {
        var entity = await _db.Vehicles.FindAsync(id);
        if (entity == null) return NotFound();

        entity.VehicleCode = dto.VehicleCode;
        entity.RegistrationNumber = dto.RegistrationNumber;
        entity.VehicleType = dto.VehicleType;
        entity.Brand = dto.Brand;
        entity.Model = dto.Model;
        entity.ManufacturingYear = dto.ManufacturingYear;
        entity.FuelType = dto.FuelType;
        entity.EngineCapacityCc = dto.EngineCapacityCc;
        entity.CurrentOdometerKm = dto.CurrentOdometerKm;
        entity.ExpectedMileageKmPerL = dto.ExpectedMileageKmPerL;
        entity.AssignedDriverId = dto.AssignedDriverId;
        entity.VehicleStatus = dto.VehicleStatus;
        entity.LastServiceDate = dto.LastServiceDate;
        entity.NextServiceDate = dto.NextServiceDate;
        entity.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(entity);
    }

    [Authorize(Roles = "SuperAdmin,FleetManager")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var entity = await _db.Vehicles.FindAsync(id);
        if (entity == null) return NotFound();
        _db.Vehicles.Remove(entity);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("drivers-lookup")]
    public async Task<IActionResult> GetDriversLookup()
    {
        var drivers = await _db.Drivers.OrderBy(d => d.FullName).Select(d => new { d.DriverId, d.FullName }).ToListAsync();
        return Ok(drivers);
    }
}
