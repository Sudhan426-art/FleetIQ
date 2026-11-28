using System.Globalization;
using System.Security.Claims;
using ClosedXML.Excel;
using FleetIQ.API.Data;
using FleetIQ.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FleetIQ.API.Controllers;

[Authorize]
[ApiController]
[Route("api/data-import")]
public class DataImportController : ControllerBase
{
    private readonly FleetDbContext _db;

    public DataImportController(FleetDbContext db)
    {
        _db = db;
    }

    public class ParsedRowDto
    {
        public int RowNumber { get; set; }
        public string VehicleCode { get; set; } = "";
        public string Date { get; set; } = "";
        public decimal? DistanceKm { get; set; }
        public decimal? FuelConsumedL { get; set; }
        public decimal? FuelCostInr { get; set; }
        public decimal? OdometerKm { get; set; }
        public decimal? EngineTempC { get; set; }
        public decimal? BatteryVoltage { get; set; }
        public decimal? TyrePressurePsi { get; set; }
        public int? IdleDurationMin { get; set; }
        public int? HarshBrakingCount { get; set; }
        public string MaintenanceHistory { get; set; } = "None";
        public bool IsValid { get; set; }
        public string? ValidationError { get; set; }
    }

    [HttpGet("history")]
    public async Task<IActionResult> GetHistory()
    {
        var history = await _db.DataImportHistory
            .Include(h => h.UploadedByUser)
            .OrderByDescending(h => h.ImportedAt)
            .Select(h => new
            {
                h.ImportId,
                h.FileName,
                h.FileType,
                uploadedBy = h.UploadedByUser != null ? h.UploadedByUser.FullName : "System",
                h.TotalRows,
                h.ValidRows,
                h.InvalidRows,
                h.Status,
                h.ValidationSummary,
                h.ImportedAt,
            })
            .ToListAsync();
        return Ok(history);
    }

    [HttpPost("preview")]
    public async Task<IActionResult> PreviewFile(IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "Please upload a non-empty CSV or Excel (.xlsx) file." });

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext != ".csv" && ext != ".xlsx")
            return BadRequest(new { message = "Only .csv and .xlsx files are supported." });

        var knownVehicles = await _db.Vehicles.Select(v => v.VehicleCode).ToHashSetAsync();
        var rows = ext == ".csv" ? await ParseCsvAsync(file, knownVehicles) : ParseExcel(file, knownVehicles);

        var validCount = rows.Count(r => r.IsValid);
        var invalidCount = rows.Count - validCount;

        return Ok(new
        {
            fileName = file.FileName,
            fileType = ext == ".csv" ? "CSV" : "XLSX",
            totalRows = rows.Count,
            validRows = validCount,
            invalidRows = invalidCount,
            previewRows = rows.Take(50).ToList(),
            errors = rows.Where(r => !r.IsValid).Take(20).Select(r => new { r.RowNumber, r.ValidationError }),
        });
    }

    [HttpPost("commit")]
    public async Task<IActionResult> CommitFile(IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "No file provided." });

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (ext != ".csv" && ext != ".xlsx")
            return BadRequest(new { message = "Only .csv and .xlsx files are supported." });

        var vehicles = await _db.Vehicles.ToDictionaryAsync(v => v.VehicleCode);
        var rows = ext == ".csv"
            ? await ParseCsvAsync(file, vehicles.Keys.ToHashSet())
            : ParseExcel(file, vehicles.Keys.ToHashSet());

        var validRows = rows.Where(r => r.IsValid).ToList();
        var invalidRows = rows.Count - validRows.Count;

        foreach (var r in validRows)
        {
            var v = vehicles[r.VehicleCode];
            var recDate = DateTime.Parse(r.Date, CultureInfo.InvariantCulture);
            var dist = r.DistanceKm!.Value;
            var fuel = r.FuelConsumedL!.Value;
            var actualM = fuel > 0 ? Math.Round(dist / fuel, 2) : v.ExpectedMileageKmPerL;
            var lossPct = v.ExpectedMileageKmPerL > 0 ? (1m - actualM / v.ExpectedMileageKmPerL) * 100m : 0m;

            _db.FuelRecords.Add(new FuelRecord
            {
                VehicleId = v.VehicleId,
                RecordDate = recDate,
                DistanceKm = dist,
                FuelConsumedLiters = fuel,
                FuelCostInr = r.FuelCostInr ?? Math.Round(fuel * 95m, 2),
                ActualMileageKmPerL = actualM,
                ExpectedMileageKmPerL = v.ExpectedMileageKmPerL,
                IdleDurationMinutes = r.IdleDurationMin ?? 15,
                IdleFuelLiters = Math.Round((r.IdleDurationMin ?? 15) * 0.015m, 2),
                OdometerKm = r.OdometerKm ?? v.CurrentOdometerKm,
                IsAnomaly = lossPct >= 16m,
                AnomalyScore = lossPct >= 16m ? Math.Round(lossPct / 100m, 4) : 0.05m,
            });

            _db.VehicleSensorRecords.Add(new VehicleSensorRecord
            {
                VehicleId = v.VehicleId,
                RecordedAt = recDate.AddHours(12),
                EngineTemperatureC = r.EngineTempC ?? 90m,
                BatteryVoltage = r.BatteryVoltage ?? 12.8m,
                EngineVibrationMmS = 2.2m,
                OilConditionPct = 78m,
                BrakeConditionPct = 80m,
                TyrePressurePsi = r.TyrePressurePsi ?? 32m,
                TyreWearPct = 25m,
                OdometerKm = r.OdometerKm ?? v.CurrentOdometerKm,
                IsSimulated = true,
            });
        }

        int? userId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : null;
        var history = new DataImportHistory
        {
            FileName = file.FileName,
            FileType = ext == ".csv" ? "CSV" : "XLSX",
            UploadedByUserId = userId,
            TotalRows = rows.Count,
            ValidRows = validRows.Count,
            InvalidRows = invalidRows,
            Status = invalidRows == 0 ? "Completed" : (validRows.Count > 0 ? "CompletedWithWarnings" : "Failed"),
            ValidationSummary = $"Imported {validRows.Count} valid records; skipped {invalidRows} invalid rows.",
        };
        _db.DataImportHistory.Add(history);
        await _db.SaveChangesAsync();

        return Ok(history);
    }

    private static async Task<List<ParsedRowDto>> ParseCsvAsync(IFormFile file, HashSet<string> knownVehicles)
    {
        var list = new List<ParsedRowDto>();
        using var reader = new StreamReader(file.OpenReadStream());
        await reader.ReadLineAsync(); // skip header
        int rowNum = 1;
        while (!reader.EndOfStream)
        {
            rowNum++;
            var line = await reader.ReadLineAsync();
            if (string.IsNullOrWhiteSpace(line)) continue;
            var cols = line.Split(',');
            list.Add(ValidateRow(rowNum, cols, knownVehicles));
        }
        return list;
    }

    private static List<ParsedRowDto> ParseExcel(IFormFile file, HashSet<string> knownVehicles)
    {
        var list = new List<ParsedRowDto>();
        using var stream = file.OpenReadStream();
        using var wb = new XLWorkbook(stream);
        var ws = wb.Worksheets.First();
        var range = ws.RangeUsed();
        if (range == null) return list;

        int rowNum = 1;
        foreach (var row in range.RowsUsed().Skip(1))
        {
            rowNum++;
            var cols = Enumerable.Range(1, 13).Select(i => row.Cell(i).GetString()).ToArray();
            list.Add(ValidateRow(rowNum, cols, knownVehicles));
        }
        return list;
    }

    private static ParsedRowDto ValidateRow(int rowNum, string[] cols, HashSet<string> knownVehicles)
    {
        var dto = new ParsedRowDto { RowNumber = rowNum };
        if (cols.Length < 10)
        {
            dto.IsValid = false;
            dto.ValidationError = "Insufficient columns (expected at least 10).";
            return dto;
        }

        // Support both with or without Registration Number column
        int offset = cols.Length >= 13 && DateTime.TryParse(cols[2], out _) ? 1 : 0;
        dto.VehicleCode = cols[0].Trim();
        dto.Date = cols[1 + offset].Trim();

        var errors = new List<string>();
        if (string.IsNullOrWhiteSpace(dto.VehicleCode) || !knownVehicles.Contains(dto.VehicleCode))
            errors.Add($"Unknown Vehicle ID '{dto.VehicleCode}'");
        if (!DateTime.TryParse(dto.Date, CultureInfo.InvariantCulture, DateTimeStyles.None, out _))
            errors.Add("Invalid Date");

        if (decimal.TryParse(cols[2 + offset], NumberStyles.Any, CultureInfo.InvariantCulture, out var dist) && dist > 0) dto.DistanceKm = dist;
        else errors.Add("Invalid Distance");

        if (decimal.TryParse(cols[3 + offset], NumberStyles.Any, CultureInfo.InvariantCulture, out var fuel) && fuel > 0) dto.FuelConsumedL = fuel;
        else errors.Add("Invalid Fuel consumed");

        if (decimal.TryParse(cols[4 + offset], NumberStyles.Any, CultureInfo.InvariantCulture, out var cost)) dto.FuelCostInr = cost;
        if (decimal.TryParse(cols[5 + offset], NumberStyles.Any, CultureInfo.InvariantCulture, out var odo)) dto.OdometerKm = odo;
        if (decimal.TryParse(cols[6 + offset], NumberStyles.Any, CultureInfo.InvariantCulture, out var temp)) dto.EngineTempC = temp;
        if (decimal.TryParse(cols[7 + offset], NumberStyles.Any, CultureInfo.InvariantCulture, out var batt)) dto.BatteryVoltage = batt;
        if (decimal.TryParse(cols[8 + offset], NumberStyles.Any, CultureInfo.InvariantCulture, out var psi)) dto.TyrePressurePsi = psi;
        if (cols.Length > 9 + offset && int.TryParse(cols[9 + offset], out var idle)) dto.IdleDurationMin = idle;
        if (cols.Length > 10 + offset && int.TryParse(cols[10 + offset], out var harsh)) dto.HarshBrakingCount = harsh;
        if (cols.Length > 11 + offset) dto.MaintenanceHistory = cols[11 + offset].Trim();

        dto.IsValid = errors.Count == 0;
        dto.ValidationError = errors.Count > 0 ? string.Join("; ", errors) : null;
        return dto;
    }
}
