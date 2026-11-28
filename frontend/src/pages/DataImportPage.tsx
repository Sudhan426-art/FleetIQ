import React, { useEffect, useState } from 'react';
import { Upload, CheckCircle2, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import { api } from '../api/client';

export const DataImportPage: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const loadHistory = async () => {
    const { data } = await api.get('/data-import/history');
    setHistory(data);
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handlePreview = async () => {
    if (!file) return;
    setLoading(true);
    setMessage('');
    const fd = new FormData();
    fd.append('file', file);
    try {
      const { data } = await api.post('/data-import/preview', fd);
      setPreview(data);
    } catch (err: any) {
      setMessage(err.response?.data?.message || 'Preview failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = async () => {
    if (!file) return;
    setLoading(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const { data } = await api.post('/data-import/commit', fd);
      setMessage(`Successfully imported ${data.validRows} records (${data.invalidRows} invalid skipped).`);
      setPreview(null);
      setFile(null);
      loadHistory();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Data Import & Validation</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Upload CSV or Excel (.xlsx) vehicle operation logs, preview rows, validate missing/invalid fields, and commit to SQL database
        </p>
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <label className="flex-1 flex items-center gap-3 p-4 rounded-xl border-2 border-dashed border-slate-700 hover:border-blue-500 cursor-pointer">
            <FileSpreadsheet className="text-blue-400" size={24} />
            <div>
              <div className="text-sm font-semibold">{file ? file.name : 'Choose CSV or Excel (.xlsx) file'}</div>
              <div className="text-xs text-slate-400">Required: Vehicle ID, Date, Distance travelled, Fuel consumed, Fuel cost, Odometer, Engine temp, Battery, Tyre pressure</div>
            </div>
            <input type="file" accept=".csv,.xlsx" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </label>
          <button
            disabled={!file || loading}
            onClick={handlePreview}
            className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-50"
          >
            <Upload size={16} /> {loading ? 'Processing...' : 'Preview & Validate'}
          </button>
        </div>

        {message && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm">
            {message}
          </div>
        )}

        {preview && (
          <div className="space-y-4 pt-2 border-t border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-4 text-sm">
                <span>Total: <strong>{preview.totalRows}</strong></span>
                <span className="text-emerald-400 flex items-center gap-1"><CheckCircle2 size={15} /> Valid: <strong>{preview.validRows}</strong></span>
                <span className="text-rose-400 flex items-center gap-1"><AlertTriangle size={15} /> Invalid: <strong>{preview.invalidRows}</strong></span>
              </div>
              <button
                onClick={handleCommit}
                disabled={preview.validRows === 0 || loading}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold disabled:opacity-50"
              >
                Import {preview.validRows} Valid Records
              </button>
            </div>

            <div className="overflow-x-auto max-h-72 border border-slate-800 rounded-lg">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-800 text-slate-400 uppercase">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Vehicle</th>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Distance</th>
                    <th className="px-3 py-2">Fuel (L)</th>
                    <th className="px-3 py-2">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {preview.previewRows.map((r: any) => (
                    <tr key={r.rowNumber}>
                      <td className="px-3 py-2">{r.rowNumber}</td>
                      <td className="px-3 py-2">{r.vehicleCode}</td>
                      <td className="px-3 py-2">{r.date}</td>
                      <td className="px-3 py-2">{r.distanceKm ?? '-'}</td>
                      <td className="px-3 py-2">{r.fuelConsumedL ?? '-'}</td>
                      <td className="px-3 py-2">
                        {r.isValid ? <span className="text-emerald-400">Valid</span> : <span className="text-rose-400">{r.validationError}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="font-semibold text-sm mb-3">Import History</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">File Name</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Rows (Valid / Total)</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Imported At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {history.map((h) => (
                <tr key={h.importId}>
                  <td className="px-4 py-2.5 font-medium">{h.fileName}</td>
                  <td className="px-4 py-2.5">{h.fileType}</td>
                  <td className="px-4 py-2.5">{h.validRows} / {h.totalRows}</td>
                  <td className="px-4 py-2.5 text-emerald-400">{h.status}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-400">{new Date(h.importedAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
