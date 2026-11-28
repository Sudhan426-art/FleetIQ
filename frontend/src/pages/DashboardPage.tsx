import React, { useEffect, useState } from 'react';
import {
  Truck,
  Activity,
  PauseCircle,
  Wrench,
  AlertTriangle,
  Fuel,
  Gauge,
  IndianRupee,
  TrendingDown,
  Sparkles,
  Filter,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { api } from '../api/client';
import { KpiCard } from '../components/KpiCard';

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [category, setCategory] = useState('All');
  const [vehicleId, setVehicleId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const params: any = {};
      if (category !== 'All') params.category = category;
      if (vehicleId) params.vehicleId = vehicleId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const [dashRes, vehRes] = await Promise.all([
        api.get('/dashboard/summary', { params }),
        vehicles.length === 0 ? api.get('/vehicles') : Promise.resolve({ data: vehicles }),
      ]);
      setData(dashRes.data);
      if (vehicles.length === 0) setVehicles(vehRes.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [category, vehicleId, startDate, endDate]);

  if (loading && !data) {
    return <div className="p-12 text-center text-slate-400">Loading enterprise fleet analytics...</div>;
  }
  if (error) {
    return <div className="p-6 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400">{error}</div>;
  }
  if (!data) return null;

  const { kpis, charts } = data;
  const riskColors: Record<string, string> = {
    LOW: '#10b981',
    MEDIUM: '#f59e0b',
    HIGH: '#f97316',
    CRITICAL: '#ef4444',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Executive Fleet Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time operational intelligence, predictive risk, and cost-saving insights (Simulated demonstration telemetry)
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
          <Filter size={15} className="text-slate-400 ml-1" />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="bg-slate-100 dark:bg-slate-800 text-xs rounded-lg px-2.5 py-1.5 border border-slate-200 dark:border-slate-700"
          >
            {['All', 'Truck', 'Van', 'Bike', 'Car', 'Bus'].map((c) => (
              <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>
            ))}
          </select>
          <select
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
            className="bg-slate-100 dark:bg-slate-800 text-xs rounded-lg px-2.5 py-1.5 border border-slate-200 dark:border-slate-700"
          >
            <option value="">All Vehicles</option>
            {vehicles.map((v) => (
              <option key={v.vehicleId} value={v.vehicleId}>{v.registrationNumber} ({v.vehicleType})</option>
            ))}
          </select>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="bg-slate-100 dark:bg-slate-800 text-xs rounded-lg px-2 py-1.5 border border-slate-200 dark:border-slate-700"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="bg-slate-100 dark:bg-slate-800 text-xs rounded-lg px-2 py-1.5 border border-slate-200 dark:border-slate-700"
          />
        </div>
      </div>

      {/* 10 KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        <KpiCard title="Total Vehicles" value={kpis.totalVehicles} icon={<Truck size={18} />} accent="blue" />
        <KpiCard title="Active Vehicles" value={kpis.activeVehicles} icon={<Activity size={18} />} accent="emerald" />
        <KpiCard title="Inactive Vehicles" value={kpis.inactiveVehicles} icon={<PauseCircle size={18} />} accent="indigo" />
        <KpiCard title="Under Maintenance" value={kpis.underMaintenanceVehicles} icon={<Wrench size={18} />} accent="amber" />
        <KpiCard title="Vehicles at Risk" value={kpis.vehiclesAtRisk} icon={<AlertTriangle size={18} />} accent="rose" />
        <KpiCard title="Total Fuel Consumed" value={`${kpis.totalFuelConsumptionLiters.toLocaleString()} L`} icon={<Fuel size={18} />} accent="cyan" />
        <KpiCard title="Avg Fuel Efficiency" value={`${kpis.averageFuelEfficiencyKmPerL} km/L`} icon={<Gauge size={18} />} accent="blue" />
        <KpiCard title="Total Maint. Cost" value={`₹${kpis.totalMaintenanceCostInr.toLocaleString()}`} icon={<IndianRupee size={18} />} accent="amber" />
        <KpiCard title="Predicted Maint. Cost" value={`₹${kpis.predictedMaintenanceCostInr.toLocaleString()}`} icon={<TrendingDown size={18} />} accent="rose" />
        <KpiCard title="Potential Monthly Savings" value={`₹${kpis.potentialMonthlySavingsInr.toLocaleString()}`} icon={<Sparkles size={18} />} accent="emerald" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-semibold text-sm mb-4">Fuel Consumption Trends (Last 30 Days)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.fuelTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="fuelLiters" name="Fuel (L)" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-semibold text-sm mb-4">Vehicle Mileage Comparison (Expected vs Actual km/L)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.mileageComparison.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="vehicleCode" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="expected" name="Expected km/L" fill="#64748b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" name="Actual km/L" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-semibold text-sm mb-4">Monthly Maintenance Expenses (₹)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyMaintenance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="cost" name="Expense (₹)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-semibold text-sm mb-4">Vehicle Health Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts.healthDistribution} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                  {charts.healthDistribution.map((entry: any, i: number) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-semibold text-sm mb-4">AI Risk Prediction Overview</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.riskOverview}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="risk" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Vehicles" radius={[4, 4, 0, 0]}>
                  {charts.riskOverview.map((entry: any, i: number) => (
                    <Cell key={i} fill={riskColors[entry.risk] || '#3b82f6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 3 */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-semibold text-sm mb-4">Vehicle Utilization Rate (%)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.utilizationRate.slice(0, 10)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                <YAxis dataKey="vehicle" type="category" width={110} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="utilizationPct" name="Utilization %" fill="#06b6d4" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="font-semibold text-sm mb-4">Driver Performance Analytics</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.driverAnalytics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="driver" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="safetyScore" name="Safety Score" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="fuelScore" name="Fuel Score" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
