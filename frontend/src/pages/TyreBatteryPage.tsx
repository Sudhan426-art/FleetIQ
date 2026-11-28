import React, { useEffect, useState } from 'react';
import { BatteryCharging, Disc } from 'lucide-react';
import { api } from '../api/client';

export const TyreBatteryPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/tyre-battery').then((r) => setItems(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-12 text-center text-slate-400">Loading tyre and battery diagnostics...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tyre & Battery Monitoring</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Tyre pressure, wear, replacement forecasts, battery voltage, and alternator charging health
        </p>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {items.map((v) => (
          <div key={v.vehicleId} className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold">{v.registrationNumber}</h3>
                <p className="text-xs text-slate-400">{v.vehicleCode} • {v.vehicleType}</p>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800/70 space-y-1.5 text-xs">
              <div className="flex items-center justify-between font-semibold">
                <span className="flex items-center gap-1.5"><Disc size={14} className="text-cyan-400" /> Tyre Analytics</span>
                <span className={v.tyre.status === 'Normal' ? 'text-emerald-400' : 'text-amber-400'}>{v.tyre.status}</span>
              </div>
              <div className="flex justify-between"><span>Pressure (vs Nominal):</span><strong>{v.tyre.currentPsi} / {v.tyre.nominalPsi} PSI</strong></div>
              <div className="flex justify-between"><span>Estimated Wear:</span><strong>{v.tyre.wearPct}%</strong></div>
              <div className="flex justify-between"><span>Replacement Window:</span><strong>{v.tyre.replacementPrediction}</strong></div>
            </div>

            <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800/70 space-y-1.5 text-xs">
              <div className="flex items-center justify-between font-semibold">
                <span className="flex items-center gap-1.5"><BatteryCharging size={14} className="text-emerald-400" /> Battery Analytics</span>
                <span className={v.battery.status === 'Healthy' ? 'text-emerald-400' : v.battery.status === 'Warning' ? 'text-amber-400' : 'text-rose-400'}>{v.battery.status}</span>
              </div>
              <div className="flex justify-between"><span>Voltage / Health:</span><strong>{v.battery.voltage}V ({v.battery.healthPct}%)</strong></div>
              <div className="flex justify-between"><span>Charging Pattern:</span><strong>{v.battery.chargingPattern}</strong></div>
              <div className="flex justify-between"><span>Replacement Window:</span><strong>{v.battery.replacementPrediction}</strong></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
