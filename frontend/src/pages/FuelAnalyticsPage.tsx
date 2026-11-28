import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Fuel } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { api } from '../api/client';

export const FuelAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/fuel').then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-12 text-center text-slate-400">Running Isolation Forest & XGBoost fuel diagnostics...</div>;
  if (!data) return null;

  const anomalies = data.vehicles.filter((v: any) => v.isAnomaly);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Intelligent Fuel Analytics</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          ML-driven anomaly detection (Isolation Forest) comparing expected vs actual mileage, idle fuel loss, and financial impact
        </p>
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="font-semibold text-sm mb-4">Fleet Expected vs Actual Mileage Trend (km/L)</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="expectedMileage" name="Expected km/L" stroke="#10b981" strokeDasharray="4 4" />
              <Line type="monotone" dataKey="actualMileage" name="Actual km/L" stroke="#3b82f6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <AlertTriangle className="text-amber-400" size={18} />
          Detected Fuel Anomalies ({anomalies.length} Vehicles)
        </h2>
        <div className="grid lg:grid-cols-2 gap-4">
          {anomalies.map((v: any) => (
            <div key={v.vehicleId} className="rounded-xl bg-white dark:bg-slate-900 border border-amber-500/30 p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-bold text-base">{v.registrationNumber} <span className="text-xs font-normal text-slate-400">({v.vehicleType} • {v.vehicleCode})</span></div>
                  <div className="text-xs text-slate-400">Driver: {v.driverName}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-400 text-xs font-semibold">
                  -{v.efficiencyLossPct}% Efficiency Loss
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs bg-slate-100 dark:bg-slate-800/70 p-3 rounded-lg">
                <div>Expected: <strong>{v.expectedMileage} km/L</strong></div>
                <div>Actual (20d): <strong className="text-rose-400">{v.actualMileage} km/L</strong></div>
                <div>Cost/km: <strong>₹{v.fuelCostPerKm}</strong></div>
              </div>

              {v.aiAnalysis ? (
                <div className="text-xs space-y-2">
                  <div>
                    <span className="font-semibold text-slate-300">Possible Contributing Factors:</span>
                    <ul className="list-disc pl-4 mt-1 text-slate-400 space-y-0.5">
                      {v.aiAnalysis.possible_causes?.map((c: string, i: number) => <li key={i}>{c}</li>)}
                    </ul>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-300">Recommended Actions:</span>
                    <ul className="list-disc pl-4 mt-1 text-emerald-400 space-y-0.5">
                      {v.aiAnalysis.recommendations?.map((r: string, i: number) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                  <div className="flex flex-wrap items-center justify-between pt-2 border-t border-slate-800 text-[11px]">
                    <span>Confidence: <strong>{v.aiAnalysis.confidence_pct}%</strong></span>
                    <span className="text-amber-400 font-semibold">Est. Extra Fuel Expense: ₹{Number(v.aiAnalysis.estimated_monthly_extra_cost_inr).toLocaleString()}/mo</span>
                  </div>
                  <p className="text-[11px] italic text-slate-500">{v.aiAnalysis.verification_note}</p>
                </div>
              ) : (
                <p className="text-xs text-slate-400">Idle fuel consumed: {v.idleFuelLiters} L ({v.avgIdleMinutesPerDay} min/day). Schedule tyre pressure, air filter, and engine inspection.</p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Vehicle</th>
              <th className="px-4 py-3">Expected</th>
              <th className="px-4 py-3">Actual</th>
              <th className="px-4 py-3">Fuel Consumed</th>
              <th className="px-4 py-3">Idle Fuel</th>
              <th className="px-4 py-3">Cost / km</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {data.vehicles.map((v: any) => (
              <tr key={v.vehicleId}>
                <td className="px-4 py-3 font-medium">{v.registrationNumber} <span className="text-xs text-slate-500">({v.vehicleType})</span></td>
                <td className="px-4 py-3">{v.expectedMileage} km/L</td>
                <td className="px-4 py-3 font-semibold">{v.actualMileage} km/L</td>
                <td className="px-4 py-3">{v.fuelConsumedLiters} L</td>
                <td className="px-4 py-3">{v.idleFuelLiters} L</td>
                <td className="px-4 py-3">₹{v.fuelCostPerKm}</td>
                <td className="px-4 py-3">
                  {v.isAnomaly ? (
                    <span className="inline-flex items-center gap-1 text-rose-400 text-xs font-semibold"><Fuel size={13} /> Anomaly (-{v.efficiencyLossPct}%)</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-semibold"><CheckCircle2 size={13} /> Normal</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
