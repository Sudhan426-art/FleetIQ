import React, { useEffect, useState } from 'react';
import { Sparkles, Send, CheckCircle, RefreshCw, MessageSquare } from 'lucide-react';
import { api } from '../api/client';

const SAMPLE_QUESTIONS = [
  'Why is this vehicle consuming more fuel?',
  'Which vehicle needs immediate maintenance?',
  'Which vehicle has the highest operating cost?',
  'How can I reduce monthly fleet expenses?',
  'Which drivers have poor fuel efficiency?',
  'What maintenance should be prioritised this week?',
];

export const RecommendationsPage: React.FC = () => {
  const [recs, setRecs] = useState<any[]>([]);
  const [priority, setPriority] = useState('All');
  const [loading, setLoading] = useState(true);

  const [question, setQuestion] = useState('');
  const [qaAnswer, setQaAnswer] = useState<{ answer: string; grounded_vehicles?: string[] } | null>(null);
  const [asking, setAsking] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/recommendations', { params: { priority } });
      setRecs(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [priority]);

  const askAi = async (qText?: string) => {
    const q = (qText ?? question).trim();
    if (!q) return;
    setQuestion(q);
    setAsking(true);
    try {
      const { data } = await api.post('/recommendations/ask', { question: q });
      setQaAnswer(data);
    } finally {
      setAsking(false);
    }
  };

  const updateStatus = async (id: number, status: string) => {
    await api.patch(`/recommendations/${id}/status`, { status });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="text-blue-400" size={22} /> AI Recommendation Engine
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Data-grounded actionable recommendations combining fuel, sensor, maintenance, and driver analytics
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm">
            {['All', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((p) => (
              <option key={p} value={p}>{p === 'All' ? 'All Priorities' : p}</option>
            ))}
          </select>
          <button onClick={load} className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-800" title="Refresh">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* AI Explanation Interface */}
      <div className="rounded-2xl bg-gradient-to-br from-blue-950/60 via-slate-900 to-indigo-950/60 border border-blue-500/30 p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-blue-300">
          <MessageSquare size={17} /> Ask FleetIQ AI (Grounded in Live Backend Telemetry)
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => askAi(q)}
              className="text-xs px-3 py-1.5 rounded-full bg-slate-800/80 hover:bg-blue-600/30 border border-slate-700 text-slate-200 transition"
            >
              {q}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askAi();
          }}
          className="flex gap-2"
        >
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question about fuel consumption, maintenance priority, costs, or drivers..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-sm focus:outline-none focus:border-blue-500"
          />
          <button type="submit" disabled={asking} className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60">
            <Send size={15} /> {asking ? 'Analyzing...' : 'Ask AI'}
          </button>
        </form>
        {qaAnswer && (
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-sm whitespace-pre-line space-y-2">
            <div>{qaAnswer.answer}</div>
            {qaAnswer.grounded_vehicles && qaAnswer.grounded_vehicles.length > 0 && (
              <div className="text-xs text-blue-400">
                Grounded Vehicles: {qaAnswer.grounded_vehicles.join(', ')}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 10-Field Recommendation Cards */}
      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading AI recommendations...</div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {recs.map((r) => (
            <div key={r.recommendationId} className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-blue-400 uppercase">{r.category}</span>
                  <h3 className="font-bold text-base">{r.registrationNumber} <span className="text-xs font-normal text-slate-400">({r.vehicleCode} • {r.vehicleType})</span></h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    r.priority === 'CRITICAL' ? 'bg-rose-500/15 text-rose-400' :
                    r.priority === 'HIGH' ? 'bg-orange-500/15 text-orange-400' :
                    'bg-amber-500/15 text-amber-400'
                  }`}>Priority: {r.priority}</span>
                </div>
              </div>

              <div className="text-sm font-medium text-slate-100">{r.problemDetected}</div>
              <div className="text-xs space-y-1.5 text-slate-400">
                <div><strong className="text-slate-300">Why it may have occurred:</strong> {r.possibleReasons}</div>
                <div><strong className="text-slate-300">Supporting Data:</strong> {r.supportingData}</div>
                <div><strong className="text-emerald-400">Recommended Solution:</strong> {r.recommendedSolution}</div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-xs bg-slate-100 dark:bg-slate-800/70 p-3 rounded-lg">
                <div>Risk: <strong>{r.riskLevel}</strong></div>
                <div>Est. Cost: <strong>₹{Number(r.estimatedCostInr).toLocaleString()}</strong></div>
                <div>Savings: <strong className="text-emerald-400">₹{Number(r.potentialMonthlySavingsInr).toLocaleString()}/mo</strong></div>
                <div>Confidence: <strong>{r.confidenceScorePct}%</strong></div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-slate-400">Status: <strong>{r.status}</strong></span>
                {r.status !== 'Resolved' && (
                  <button
                    onClick={() => updateStatus(r.recommendationId, 'Resolved')}
                    className="text-xs px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 font-semibold flex items-center gap-1"
                  >
                    <CheckCircle size={13} /> Mark Resolved
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
