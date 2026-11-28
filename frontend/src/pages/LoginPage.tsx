import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Lock, Mail, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { role: 'Super Admin', email: 'admin@fleetiq.ai', desc: 'Full platform & client control' },
  { role: 'Fleet Manager', email: 'fleet@fleetiq.ai', desc: 'Operations, fuel, drivers & import' },
  { role: 'Maintenance Manager', email: 'maint@fleetiq.ai', desc: 'Predictive ML, tyres & service' },
  { role: 'Client / Business Owner', email: 'client@fleetiq.ai', desc: 'Cost ROI, AI insights & PDF reports' },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@fleetiq.ai');
  const [password, setPassword] = useState('FleetIQ@2026');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to sign in. Verify backend API is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="p-8 bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-800">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-lg">FQ</div>
              <div>
                <h1 className="text-xl font-bold">FleetIQ</h1>
                <p className="text-xs text-blue-300">Enterprise Fleet Intelligence</p>
              </div>
            </div>
            <h2 className="text-2xl font-bold mt-8 leading-snug">
              AI-Powered Predictive Maintenance & Fuel Intelligence
            </h2>
            <p className="text-sm text-slate-300 mt-3">
              Transform raw vehicle telemetry into actionable maintenance decisions, anomaly detection, and monthly cost savings.
            </p>
          </div>

          <div className="mt-8 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Quick Role Sign-In (Password: FleetIQ@2026)</p>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('FleetIQ@2026');
                  }}
                  className={`text-left px-3 py-2 rounded-lg border text-xs transition ${
                    email === acc.email
                      ? 'border-blue-500 bg-blue-500/15 text-white'
                      : 'border-slate-700/70 bg-slate-800/40 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="font-semibold flex items-center justify-between">
                    <span>{acc.role}</span>
                    <span className="text-blue-400 font-mono">{acc.email}</span>
                  </div>
                  <div className="text-slate-400 text-[11px]">{acc.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-8 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-blue-400 text-xs font-semibold uppercase tracking-wider">
            <Shield size={14} /> Role-Based JWT Authentication
          </div>
          <h3 className="text-2xl font-bold mt-2">Sign in to FleetIQ</h3>
          <p className="text-sm text-slate-400 mt-1">Access your fleet command center</p>

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-3 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-3 text-slate-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
