import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';
import { api } from '../api/client';

export const AlertsPage: React.FC = () => {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [priority, setPriority] = useState('All');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/alerts', { params: { priority } });
      setAlerts(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [priority]);

  const resolve = async (id: number) => {
    await api.patch(`/alerts/${id}/resolve`);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Bell className="text-amber-400" size={22} /> Alert & Notification System
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time operational alerts for fuel anomalies, maintenance risks, battery health, and driver events
          </p>
        </div>
        <select value={priority} onChange={(e) => setPriority(e.target.value)} className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm">
          {['All', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((p) => (
            <option key={p} value={p}>{p === 'All' ? 'All Priorities' : p}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading alerts...</div>
      ) : (
        <div className="space-y-3">
          {alerts.map((a) => (
            <div key={a.alertId} className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              a.isResolved ? 'bg-slate-900/40 border-slate-800 opacity-60' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
            }`}>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    a.priority === 'CRITICAL' ? 'bg-rose-500/15 text-rose-400' :
                    a.priority === 'HIGH' ? 'bg-orange-500/15 text-orange-400' :
                    'bg-amber-500/15 text-amber-400'
                  }`}>{a.priority}</span>
                  <span className="text-xs text-slate-400">{a.alertType} • {a.registrationNumber}</span>
                </div>
                <h3 className="font-semibold text-sm">{a.title}</h3>
                <p className="text-xs text-slate-400">{a.message}</p>
              </div>
              {!a.isResolved ? (
                <button onClick={() => resolve(a.alertId)} className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 text-xs font-semibold flex items-center gap-1.5 self-start sm:self-center">
                  <CheckCircle2 size={14} /> Resolve
                </button>
              ) : (
                <span className="text-xs text-emerald-400 font-semibold">Resolved</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
