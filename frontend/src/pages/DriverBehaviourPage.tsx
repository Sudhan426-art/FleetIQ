import React, { useEffect, useState } from 'react';
import { Award, AlertCircle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { api } from '../api/client';

export const DriverBehaviourPage: React.FC = () => {
  const [drivers, setDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/drivers').then((r) => setDrivers(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-12 text-center text-slate-400">Loading driver behaviour analytics...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Driver Behaviour Analytics</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Safety & fuel-efficient driving scores, harsh braking, overspeeding, and coaching recommendations
        </p>
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="font-semibold text-sm mb-4">Driver Safety vs Fuel-Efficiency Score Comparison</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={drivers}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
              <XAxis dataKey="fullName" tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="safetyScore" name="Safety Score" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="fuelEfficiencyScore" name="Fuel Efficiency Score" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {drivers.map((d) => (
          <div key={d.driverId} className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold">{d.fullName}</h3>
                <p className="text-xs text-slate-400">{d.licenseNumber} • {d.experienceYears} yrs exp</p>
              </div>
              <Award className={d.safetyScore >= 85 ? 'text-emerald-400' : 'text-amber-400'} size={20} />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800">Safety: <strong className="text-blue-400">{d.safetyScore}/100</strong></div>
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800">Fuel Score: <strong className="text-emerald-400">{d.fuelEfficiencyScore}/100</strong></div>
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800">Harsh Braking: <strong>{d.harshBrakingCount}</strong></div>
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800">Overspeeding: <strong>{d.overspeedingEvents}</strong></div>
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800">Distance: <strong>{d.totalDistanceKm.toLocaleString()} km</strong></div>
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800">Idle Time: <strong>{d.excessiveIdlingMinutes} min</strong></div>
            </div>

            {d.behaviourAlerts?.length > 0 && (
              <div className="text-xs text-amber-400 flex items-start gap-1.5 bg-amber-500/10 p-2.5 rounded-lg">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{d.behaviourAlerts.join(' • ')}</span>
              </div>
            )}

            <p className="text-xs text-slate-400 border-t border-slate-800 pt-2">{d.recommendation}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
