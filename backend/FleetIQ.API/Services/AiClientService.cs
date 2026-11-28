using System.Net.Http.Json;
using System.Text.Json;

namespace FleetIQ.API.Services;

public class AiClientService
{
    private readonly HttpClient _http;
    private readonly ILogger<AiClientService> _logger;

    public AiClientService(HttpClient http, ILogger<AiClientService> logger)
    {
        _http = http;
        _logger = logger;
    }

    public async Task<JsonElement?> GetModelMetricsAsync()
    {
        try
        {
            return await _http.GetFromJsonAsync<JsonElement>("/models/metrics");
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "AI service unavailable for /models/metrics");
            return null;
        }
    }

    public async Task<JsonElement?> AnalyzeFuelAsync(object payload)
    {
        try
        {
            var resp = await _http.PostAsJsonAsync("/analyze/fuel", payload);
            resp.EnsureSuccessStatusCode();
            return await resp.Content.ReadFromJsonAsync<JsonElement>();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "AI service unavailable for /analyze/fuel");
            return null;
        }
    }

    public async Task<JsonElement?> AskQaAsync(string question, object fleetSnapshot)
    {
        try
        {
            var resp = await _http.PostAsJsonAsync("/qa/ask", new { question, fleet_snapshot = fleetSnapshot });
            resp.EnsureSuccessStatusCode();
            return await resp.Content.ReadFromJsonAsync<JsonElement>();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "AI service unavailable for /qa/ask");
            return null;
        }
    }

    public async Task<JsonElement?> GenerateFleetRecommendationsAsync(object fleetSnapshot)
    {
        try
        {
            var resp = await _http.PostAsJsonAsync("/analyze/fleet-recommendations", fleetSnapshot);
            resp.EnsureSuccessStatusCode();
            return await resp.Content.ReadFromJsonAsync<JsonElement>();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "AI service unavailable for /analyze/fleet-recommendations");
            return null;
        }
    }
}
