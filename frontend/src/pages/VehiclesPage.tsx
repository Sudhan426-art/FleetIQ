import React, { useEffect, useState } from 'react';
import { Plus, Search, Eye, Pencil, Trash2, X } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const VehiclesPage: React.FC = () => {
  const { user } = useAuth();
  const canEdit = user?.role === 'SuperAdmin' || user?.role === 'FleetManager';
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const [selectedDetail, setSelectedDetail] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    vehicleCode: '',
    registrationNumber: '',
    vehicleType: 'Truck',
    brand: '',
    model: '',
    manufacturingYear: 2023,
    fuelType: 'Diesel',
    engineCapacityCc: 2500,
    currentOdometerKm: 10000,
    expectedMileageKmPerL: 12,
    assignedDriverId: '' as string | number,
    vehicleStatus: 'Active',
    lastServiceDate: '',
    nextServiceDate: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [vRes, dRes] = await Promise.all([
        api.get('/vehicles', { params: { search, status: statusFilter, type: typeFilter } }),
        api.get('/vehicles/drivers-lookup'),
      ]);
      setVehicles(vRes.data);
      setDrivers(dRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [search, statusFilter, typeFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      vehicleCode: `VH-${Math.floor(1020 + Math.random() * 800)}`,
      registrationNumber: '',
      vehicleType: 'Truck',
      brand: '',
      model: '',
      manufacturingYear: 2023,
      fuelType: 'Diesel',
      engineCapacityCc: 2500,
      currentOdometerKm: 0,
      expectedMileageKmPerL: 10,
      assignedDriverId: drivers[0]?.driverId ?? '',
      vehicleStatus: 'Active',
      lastServiceDate: new Date().toISOString().slice(0, 10),
      nextServiceDate: new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const openEdit = (v: any) => {
    setEditingId(v.vehicleId);
    setForm({
      vehicleCode: v.vehicleCode,
      registrationNumber: v.registrationNumber,
      vehicleType: v.vehicleType,
      brand: v.brand,
      model: v.model,
      manufacturingYear: v.manufacturingYear,
      fuelType: v.fuelType,
      engineCapacityCc: v.engineCapacityCc,
      currentOdometerKm: v.currentOdometerKm,
      expectedMileageKmPerL: v.expectedMileageKmPerL,
      assignedDriverId: v.assignedDriverId ?? '',
      vehicleStatus: v.vehicleStatus,
      lastServiceDate: v.lastServiceDate ? v.lastServiceDate.slice(0, 10) : '',
      nextServiceDate: v.nextServiceDate ? v.nextServiceDate.slice(0, 10) : '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      manufacturingYear: Number(form.manufacturingYear),
      engineCapacityCc: Number(form.engineCapacityCc),
      currentOdometerKm: Number(form.currentOdometerKm),
      expectedMileageKmPerL: Number(form.expectedMileageKmPerL),
      assignedDriverId: form.assignedDriverId ? Number(form.assignedDriverId) : null,
      lastServiceDate: form.lastServiceDate || null,
      nextServiceDate: form.nextServiceDate || null,
    };
    if (editingId) {
      await api.put(`/vehicles/${editingId}`, payload);
    } else {
      await api.post('/vehicles', payload);
    }
    setModalOpen(false);
    load();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this vehicle and its telemetry history?')) return;
    await api.delete(`/vehicles/${id}`);
    load();
  };

  const openProfile = async (id: number) => {
    const { data } = await api.get(`/vehicles/${id}`);
    setSelectedDetail(data);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Vehicle Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Complete fleet registry, service schedules, and individual vehicle analytics</p>
        </div>
        {canEdit && (
          <button onClick={openCreate} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center gap-2 self-start">
            <Plus size={16} /> Add Vehicle
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            placeholder="Search registration, code, brand, model..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm border border-slate-200 dark:border-slate-700"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm border border-slate-200 dark:border-slate-700">
          {['All', 'Active', 'Inactive', 'UnderMaintenance', 'AtRisk'].map((s) => (
            <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
          ))}
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm border border-slate-200 dark:border-slate-700">
          {['All', 'Truck', 'Van', 'Bike', 'Car', 'Bus'].map((t) => (
            <option key={t} value={t}>{t === 'All' ? 'All Types' : t}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Vehicle</th>
              <th className="px-4 py-3">Type / Fuel</th>
              <th className="px-4 py-3">Brand & Model</th>
              <th className="px-4 py-3">Odometer</th>
              <th className="px-4 py-3">Driver</th>
              <th className="px-4 py-3">Health / Risk</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {loading ? (
              <tr><td colSpan={8} className="p-8 text-center text-slate-400">Loading vehicles...</td></tr>
            ) : vehicles.length === 0 ? (
              <tr><td colSpan={8} className="p-8 text-center text-slate-400">No vehicles found.</td></tr>
            ) : (
              vehicles.map((v) => (
                <tr key={v.vehicleId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="font-semibold">{v.registrationNumber}</div>
                    <div className="text-xs text-slate-500">{v.vehicleCode}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{v.vehicleType}</div>
                    <div className="text-xs text-slate-500">{v.fuelType} • {v.engineCapacityCc} cc</div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{v.brand} {v.model}</div>
                    <div className="text-xs text-slate-500">Year {v.manufacturingYear}</div>
                  </td>
                  <td className="px-4 py-3">{Number(v.currentOdometerKm).toLocaleString()} km</td>
                  <td className="px-4 py-3">{v.driverName}</td>
                  <td className="px-4 py-3">
                    <span className="font-semibold">{v.healthScore}/100</span>{' '}
                    <span className={`ml-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      v.riskLevel === 'CRITICAL' ? 'bg-rose-500/15 text-rose-400' :
                      v.riskLevel === 'HIGH' ? 'bg-orange-500/15 text-orange-400' :
                      v.riskLevel === 'MEDIUM' ? 'bg-amber-500/15 text-amber-400' : 'bg-emerald-500/15 text-emerald-400'
                    }`}>{v.riskLevel}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                      v.vehicleStatus === 'Active' ? 'bg-emerald-500/15 text-emerald-400' :
                      v.vehicleStatus === 'AtRisk' ? 'bg-rose-500/15 text-rose-400' :
                      v.vehicleStatus === 'UnderMaintenance' ? 'bg-amber-500/15 text-amber-400' : 'bg-slate-500/15 text-slate-400'
                    }`}>{v.vehicleStatus}</span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-1">
                    <button onClick={() => openProfile(v.vehicleId)} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-blue-400" title="View Profile">
                      <Eye size={16} />
                    </button>
                    {canEdit && (
                      <>
                        <button onClick={() => openEdit(v)} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-amber-400" title="Edit">
                          <Pencil size={16} />
                        </button>
                        <button onClick={() => handleDelete(v.vehicleId)} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-rose-400" title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Vehicle Profile Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">{selectedDetail.vehicle.registrationNumber} — {selectedDetail.vehicle.brand} {selectedDetail.vehicle.model}</h2>
                <p className="text-xs text-slate-400">{selectedDetail.vehicle.vehicleCode} • {selectedDetail.vehicle.vehicleType} • Driver: {selectedDetail.vehicle.driverName}</p>
              </div>
              <button onClick={() => setSelectedDetail(null)} className="p-2 rounded-lg hover:bg-slate-800"><X size={18} /></button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800">Odometer: <strong className="block text-sm mt-1">{Number(selectedDetail.vehicle.currentOdometerKm).toLocaleString()} km</strong></div>
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800">Expected Mileage: <strong className="block text-sm mt-1">{selectedDetail.vehicle.expectedMileageKmPerL} km/L</strong></div>
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800">Health Score: <strong className="block text-sm mt-1">{selectedDetail.prediction?.healthScore ?? 85}/100</strong></div>
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800">Next Service: <strong className="block text-sm mt-1">{selectedDetail.vehicle.nextServiceDate?.slice(0, 10) || 'N/A'}</strong></div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <h4 className="text-sm font-semibold mb-3">30-Day Mileage Trend (km/L)</h4>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={selectedDetail.fuelHistory.map((f: any) => ({ date: f.recordDate.slice(5, 10), actual: f.actualMileageKmPerL, expected: f.expectedMileageKmPerL }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="actual" stroke="#3b82f6" name="Actual km/L" strokeWidth={2} />
                    <Line type="monotone" dataKey="expected" stroke="#10b981" name="Expected km/L" strokeDasharray="4 4" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold mb-2">Maintenance History</h4>
              <div className="space-y-2 max-h-40 overflow-y-auto text-xs">
                {selectedDetail.maintenanceHistory.length === 0 ? (
                  <p className="text-slate-400">No recorded maintenance events.</p>
                ) : (
                  selectedDetail.maintenanceHistory.map((m: any) => (
                    <div key={m.maintenanceRecordId} className="flex justify-between p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                      <span><strong>{m.serviceDate.slice(0, 10)}</strong> — {m.category}: {m.description}</span>
                      <span className="font-semibold">₹{Number(m.costInr).toLocaleString()}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{editingId ? 'Edit Vehicle' : 'Add New Vehicle'}</h2>
              <button type="button" onClick={() => setModalOpen(false)}><X size={18} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <input required placeholder="Vehicle Code (VH-1020)" value={form.vehicleCode} onChange={(e) => setForm({ ...form, vehicleCode: e.target.value })} className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-700" />
              <input required placeholder="Registration (TN 30 AB 9999)" value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-700" />
              <select value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })} className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-700">
                {['Truck', 'Van', 'Bike', 'Car', 'Bus'].map((t) => <option key={t}>{t}</option>)}
              </select>
              <select value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })} className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-700">
                {['Diesel', 'Petrol', 'CNG', 'Electric', 'Hybrid'].map((f) => <option key={f}>{f}</option>)}
              </select>
              <input required placeholder="Brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-700" />
              <input required placeholder="Model" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-700" />
              <input type="number" required placeholder="Year" value={form.manufacturingYear} onChange={(e) => setForm({ ...form, manufacturingYear: Number(e.target.value) })} className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-700" />
              <input type="number" required placeholder="Engine CC" value={form.engineCapacityCc} onChange={(e) => setForm({ ...form, engineCapacityCc: Number(e.target.value) })} className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-700" />
              <input type="number" required placeholder="Odometer (km)" value={form.currentOdometerKm} onChange={(e) => setForm({ ...form, currentOdometerKm: Number(e.target.value) })} className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-700" />
              <input type="number" step="0.1" required placeholder="Expected Mileage (km/L)" value={form.expectedMileageKmPerL} onChange={(e) => setForm({ ...form, expectedMileageKmPerL: Number(e.target.value) })} className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-700" />
              <select value={form.assignedDriverId} onChange={(e) => setForm({ ...form, assignedDriverId: e.target.value })} className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-700">
                <option value="">Unassigned</option>
                {drivers.map((d) => <option key={d.driverId} value={d.driverId}>{d.fullName}</option>)}
              </select>
              <select value={form.vehicleStatus} onChange={(e) => setForm({ ...form, vehicleStatus: e.target.value })} className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-700">
                {['Active', 'Inactive', 'UnderMaintenance', 'AtRisk'].map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-700 text-sm">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold">Save Vehicle</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
