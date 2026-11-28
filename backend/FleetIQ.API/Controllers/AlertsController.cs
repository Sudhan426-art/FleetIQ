using FleetIQ.API.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FleetIQ.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class AlertsController : ControllerBase
{
    private readonly FleetDbContext _db;

    public AlertsController(FleetDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAlerts([FromQuery] string? priority, [FromQuery] bool? resolved)
    {
        var query = _db.Alerts.Include(a => a.Vehicle).Include(a => a.Driver).AsQueryable();
        if (!string.IsNullOrWhiteSpace(priority) && priority != "All")
            query = query.Where(a => a.Priority == priority);
        if (resolved.HasValue)
            query = query.Where(a => a.IsResolved == resolved.Value);

        var items = await query
            .OrderBy(a => a.IsResolved)
            .ThenByDescending(a => a.CreatedAt)
            .Select(a => new
            {
                a.AlertId,
                a.VehicleId,
                registrationNumber = a.Vehicle != null ? a.Vehicle.RegistrationNumber : "",
                driverName = a.Driver != null ? a.Driver.FullName : null,
                a.AlertType,
                a.Priority,
                a.Title,
                a.Message,
                a.IsRead,
                a.IsResolved,
                a.CreatedAt,
                a.ResolvedAt,
            })
            .ToListAsync();

        return Ok(items);
    }

    [HttpPatch("{id:int}/read")]
    public async Task<IActionResult> MarkRead(int id)
    {
        var alert = await _db.Alerts.FindAsync(id);
        if (alert == null) return NotFound();
        alert.IsRead = true;
        await _db.SaveChangesAsync();
        return Ok(alert);
    }

    [HttpPatch("{id:int}/resolve")]
    public async Task<IActionResult> Resolve(int id)
    {
        var alert = await _db.Alerts.FindAsync(id);
        if (alert == null) return NotFound();
        alert.IsRead = true;
        alert.IsResolved = true;
        alert.ResolvedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return Ok(alert);
    }
}
