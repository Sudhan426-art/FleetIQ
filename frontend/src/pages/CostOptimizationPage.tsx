import React, { useEffect, useState } from 'react';
import { IndianRupee, TrendingDown, AlertTriangle } from 'lucide-react';
import { api } from '../api/client';
import { KpiCard } from '../components/KpiCard';

export const CostOptimizationPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/costs').then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-12 text-center text-slate-400">Calculating fleet cost optimization...</div>;
  if (!data) return null;

  const { summary, vehicles } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Vehicle Cost Optimization</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Operating cost breakdown, cost-per-km benchmarks, underutilized assets, and savings opportunities
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Monthly Operating Cost" value={`₹${Number(summary.totalMonthlyOperatingCostInr).toLocaleString()}`} icon={<IndianRupee size={18} />} accent="blue" />
        <KpiCard title="Annual Operating Projection" value={`₹${Number(summary.totalAnnualOperatingCostInr).toLocaleString()}`} icon={<IndianRupee size={18} />} accent="indigo" />
        <KpiCard title="Unnecessary Expenditure" value={`₹${Number(summary.unnecessaryExpenditureInr).toLocaleString()}/mo`} icon={<AlertTriangle size={18} />} accent="amber" />
        <KpiCard title="Estimated Monthly Savings" value={`₹${Number(summary.totalMonthlySavingsOpportunityInr).toLocaleString()}`} icon={<TrendingDown size={18} />} accent="emerald" />
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Vehicle</th>
              <th className="px-4 py-3">Fuel / mo</th>
              <th className="px-4 py-3">Maint / mo</th>
              <th className="px-4 py-3">Monthly Total</th>
              <th className="px-4 py-3">Annual Total</th>
              <th className="px-4 py-3">Cost / km</th>
              <th className="px-4 py-3">Savings Opp.</th>
              <th className="px-4 py-3">Optimization Flags</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {vehicles.map((v: any) => (
              <tr key={v.vehicleId}>
                <td className="px-4 py-3 font-medium">{v.registrationNumber} <span className="text-xs text-slate-500">({v.vehicleType})</span></td>
                <td className="px-4 py-3">₹{Number(v.monthlyFuelCostInr).toLocaleString()}</td>
                <td className="px-4 py-3">₹{Number(v.monthlyMaintenanceCostInr).toLocaleString()}</td>
                <td className="px-4 py-3 font-semibold">₹{Number(v.monthlyOperatingCostInr).toLocaleString()}</td>
                <td className="px-4 py-3">₹{Number(v.annualOperatingCostInr).toLocaleString()}</td>
                <td className="px-4 py-3">₹{v.costPerKmInr}</td>
                <td className="px-4 py-3 text-emerald-400 font-semibold">₹{Number(v.estimatedMonthlySavingsInr).toLocaleString()}/mo</td>
                <td className="px-4 py-3">
                  {v.flags.length === 0 ? (
                    <span className="text-xs text-emerald-400">Optimal</span>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {v.flags.map((f: string, i: number) => (
                        <span key={i} className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[11px]">{f}</span>
                      ))}
                    </div>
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
