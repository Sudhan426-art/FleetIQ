import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { MapPin, Info } from 'lucide-react';
import { api } from '../api/client';

export const RoutesPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const mapRef = useRef<HTMLDivElement | null>(null);
  const leafletMap = useRef<L.Map | null>(null);

  useEffect(() => {
    api.get('/analytics/routes').then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!data || !mapRef.current || leafletMap.current) return;
    const map = L.map(mapRef.current).setView([16.5, 78.5], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    data.vehicles.forEach((v: any) => {
      const color = v.isIdleAsset ? '#f59e0b' : v.vehicleStatus === 'AtRisk' ? '#ef4444' : '#10b981';
      L.circleMarker([v.latitude, v.longitude], {
        radius: 9,
        color,
        fillColor: color,
        fillOpacity: 0.75,
      })
        .addTo(map)
        .bindPopup(
          `<strong>${v.registrationNumber}</strong> (${v.vehicleType})<br/>Driver: ${v.driverName}<br/>Utilization: ${v.utilizationPct}%<br/>Distance: ${v.totalDistanceKm} km`
        );
    });

    data.recentTrips.slice(0, 15).forEach((t: any) => {
      L.polyline(
        [
          [t.startLat, t.startLng],
          [t.endLat, t.endLng],
        ],
        { color: '#3b82f6', weight: 2, opacity: 0.55 }
      ).addTo(map);
    });

    leafletMap.current = map;
    return () => {
      map.remove();
      leafletMap.current = null;
    };
  }, [data]);

  if (loading) return <div className="p-12 text-center text-slate-400">Loading route & utilization map...</div>;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <MapPin className="text-blue-400" size={22} /> Route & Vehicle Utilization
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-1">
          <Info size={14} className="text-blue-400" /> {data.note}
        </p>
      </div>

      <div className="h-[420px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900">
        <div ref={mapRef} className="w-full h-full" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-semibold text-sm mb-3">Asset Utilization & Idle Identification</h3>
          <div className="space-y-2 max-h-80 overflow-y-auto text-xs">
            {data.vehicles.map((v: any) => (
              <div key={v.vehicleId} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800/70">
                <div>
                  <div className="font-semibold">{v.registrationNumber} ({v.vehicleType})</div>
                  <div className="text-slate-400">{v.totalTrips} trips • {v.totalDistanceKm} km • Route Eff: {v.avgRouteEfficiencyPct}%</div>
                </div>
                <div className="text-right">
                  <div className="font-bold">{v.utilizationPct}%</div>
                  {v.isIdleAsset && <span className="text-[11px] text-amber-400 font-semibold">Idle / Underutilized</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-semibold text-sm mb-3">Recent Simulated Trip History</h3>
          <div className="space-y-2 max-h-80 overflow-y-auto text-xs">
            {data.recentTrips.slice(0, 20).map((t: any) => (
              <div key={t.tripId} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800/70">
                <div>
                  <div className="font-semibold">{t.registrationNumber} — {t.tripDate}</div>
                  <div className="text-slate-400">{t.startLocation} → {t.endLocation}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">{t.distanceKm} km ({t.durationMinutes} min)</div>
                  <div className="text-slate-400">Eff: {t.routeEfficiencyPct}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
