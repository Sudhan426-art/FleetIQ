import React, { useEffect, useState } from 'react';
import { Wrench, Cpu, Info } from 'lucide-react';
import { api } from '../api/client';

export const PredictiveMaintenancePage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/maintenance').then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-12 text-center text-slate-400">Loading ML maintenance predictions...</div>;
  if (!data) return null;

  const badge = (risk: string) =>
    risk === 'CRITICAL' ? 'bg-rose-500/15 text-rose-400 border-rose-500/30' :
    risk === 'HIGH' ? 'bg-orange-500/15 text-orange-400 border-orange-500/30' :
    risk === 'MEDIUM' ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' :
    'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Predictive Maintenance</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          XGBoost & Random Forest risk classification with transparent weighted vehicle health scoring (0–100)
        </p>
      </div>

      {data.mlMetrics && (
        <div className="rounded-xl bg-blue-500/10 border border-blue-500/30 p-4 text-xs space-y-2">
          <div className="flex items-center gap-2 font-semibold text-blue-400">
            <Cpu size={16} /> ML Pipeline Evaluation Metrics (Demonstration Model — Synthetic Split)
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>XGBoost Accuracy: <strong>{(data.mlMetrics.predictive_maintenance_model.xgboost_accuracy * 100).toFixed(1)}%</strong></div>
            <div>XGBoost Macro-F1: <strong>{data.mlMetrics.predictive_maintenance_model.xgboost_f1_macro}</strong></div>
            <div>RandomForest Accuracy: <strong>{(data.mlMetrics.predictive_maintenance_model.random_forest_accuracy * 100).toFixed(1)}%</strong></div>
            <div>Fuel Regression R²: <strong>{data.mlMetrics.fuel_efficiency_regression_model.r2_score}</strong></div>
          </div>
          <p className="text-slate-400 flex items-center gap-1.5"><Info size={13} /> {data.mlMetrics.disclaimer}</p>
        </div>
      )}

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {data.predictions.map((p: any) => (
          <div key={p.predictionId} className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-base">{p.registrationNumber}</h3>
                <p className="text-xs text-slate-400">{p.vehicleCode} • {p.vehicleType} • Age {p.vehicleAgeYears}y</p>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${badge(p.riskLevel)}`}>{p.riskLevel}</span>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Vehicle Health Score</span>
                <span className="font-bold">{p.healthScore} / 100</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full ${p.healthScore >= 80 ? 'bg-emerald-500' : p.healthScore >= 60 ? 'bg-amber-500' : 'bg-rose-500'}`}
                  style={{ width: `${p.healthScore}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-100 dark:bg-slate-800/70 p-3 rounded-lg">
              <div>Category: <strong className="text-blue-400">{p.predictedCategory}</strong></div>
              <div>Est. Cost: <strong>₹{Number(p.estimatedCostInr).toLocaleString()}</strong></div>
              <div>Inspect By: <strong>{p.recommendedInspectionDate?.slice(0, 10)}</strong></div>
              <div>Confidence: <strong>{p.confidencePct}%</strong></div>
            </div>

            {p.telemetry && (
              <div className="grid grid-cols-3 gap-1.5 text-[11px] text-slate-400">
                <div>Temp: <strong className="text-slate-200">{p.telemetry.engineTemperatureC}°C</strong></div>
                <div>Batt: <strong className="text-slate-200">{p.telemetry.batteryVoltage}V</strong></div>
                <div>Oil: <strong className="text-slate-200">{p.telemetry.oilConditionPct}%</strong></div>
                <div>Brake: <strong className="text-slate-200">{p.telemetry.brakeConditionPct}%</strong></div>
                <div>Vib: <strong className="text-slate-200">{p.telemetry.engineVibrationMmS} mm/s</strong></div>
                <div>Tyre: <strong className="text-slate-200">{p.telemetry.tyrePressurePsi} PSI</strong></div>
              </div>
            )}

            <p className="text-xs text-slate-400 flex items-start gap-1.5 pt-2 border-t border-slate-800">
              <Wrench size={14} className="shrink-0 mt-0.5 text-slate-500" />
              <span>{p.explanation}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
