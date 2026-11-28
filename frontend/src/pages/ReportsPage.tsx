import React, { useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FileText, Download } from 'lucide-react';
import { api } from '../api/client';

const REPORTS = [
  { id: 'fleet', title: 'Fleet Performance Report', desc: 'KPI summary, vehicle health, utilization, and operational status.' },
  { id: 'fuel', title: 'Fuel Efficiency Report', desc: 'Expected vs actual mileage, fuel anomalies, idle fuel loss, and financial impact.' },
  { id: 'maintenance', title: 'Maintenance Prediction Report', desc: 'ML health scores, risk classifications, inspection dates, and estimated costs.' },
  { id: 'driver', title: 'Driver Behaviour Report', desc: 'Safety scores, fuel-efficient driving scores, harsh braking, and coaching.' },
  { id: 'cost', title: 'Cost Optimization Report', desc: 'Monthly & annual operating cost, cost/km, and estimated savings opportunities.' },
  { id: 'ai', title: 'AI Recommendation Report', desc: 'Full 10-field prioritized AI recommendations with confidence & ROI.' },
];

export const ReportsPage: React.FC = () => {
  const [generating, setGenerating] = useState<string | null>(null);

  const generatePdf = async (reportId: string, title: string) => {
    setGenerating(reportId);
    try {
      const doc = new jsPDF();
      doc.setFontSize(18);
      doc.text(`FleetIQ — ${title}`, 14, 18);
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Generated: ${new Date().toLocaleString()} | Simulated Demonstration Dataset`, 14, 25);

      if (reportId === 'fleet') {
        const { data } = await api.get('/dashboard/summary');
        const k = data.kpis;
        autoTable(doc, {
          startY: 32,
          head: [['KPI Metric', 'Value']],
          body: [
            ['Total Vehicles', String(k.totalVehicles)],
            ['Active / At Risk', `${k.activeVehicles} / ${k.vehiclesAtRisk}`],
            ['Total Fuel Consumed', `${k.totalFuelConsumptionLiters} L`],
            ['Average Fuel Efficiency', `${k.averageFuelEfficiencyKmPerL} km/L`],
            ['Predicted Maintenance Cost', `INR ${k.predictedMaintenanceCostInr.toLocaleString()}`],
            ['Potential Monthly Savings', `INR ${k.potentialMonthlySavingsInr.toLocaleString()}`],
          ],
        });
      } else if (reportId === 'fuel') {
        const { data } = await api.get('/analytics/fuel');
        autoTable(doc, {
          startY: 32,
          head: [['Vehicle', 'Expected km/L', 'Actual km/L', 'Loss %', 'Cost/km (INR)']],
          body: data.vehicles.map((v: any) => [
            v.registrationNumber,
            v.expectedMileage,
            v.actualMileage,
            `${v.efficiencyLossPct}%`,
            v.fuelCostPerKm,
          ]),
        });
      } else if (reportId === 'maintenance') {
        const { data } = await api.get('/analytics/maintenance');
        autoTable(doc, {
          startY: 32,
          head: [['Vehicle', 'Health', 'Risk', 'Category', 'Inspect By', 'Est. Cost (INR)']],
          body: data.predictions.map((p: any) => [
            p.registrationNumber,
            `${p.healthScore}/100`,
            p.riskLevel,
            p.predictedCategory,
            p.recommendedInspectionDate?.slice(0, 10),
            p.estimatedCostInr,
          ]),
        });
      } else if (reportId === 'driver') {
        const { data } = await api.get('/analytics/drivers');
        autoTable(doc, {
          startY: 32,
          head: [['Driver', 'Safety Score', 'Fuel Score', 'Harsh Braking', 'Overspeeding']],
          body: data.map((d: any) => [d.fullName, d.safetyScore, d.fuelEfficiencyScore, d.harshBrakingCount, d.overspeedingEvents]),
        });
      } else if (reportId === 'cost') {
        const { data } = await api.get('/analytics/costs');
        autoTable(doc, {
          startY: 32,
          head: [['Vehicle', 'Monthly Total (INR)', 'Annual (INR)', 'Cost/km', 'Savings/mo (INR)']],
          body: data.vehicles.map((v: any) => [
            v.registrationNumber,
            v.monthlyOperatingCostInr,
            v.annualOperatingCostInr,
            v.costPerKmInr,
            v.estimatedMonthlySavingsInr,
          ]),
        });
      } else if (reportId === 'ai') {
        const { data } = await api.get('/recommendations');
        autoTable(doc, {
          startY: 32,
          head: [['Vehicle', 'Priority', 'Problem Detected', 'Recommended Solution', 'Savings/mo']],
          body: data.map((r: any) => [
            r.registrationNumber,
            r.priority,
            r.problemDetected,
            r.recommendedSolution,
            `INR ${r.potentialMonthlySavingsInr}`,
          ]),
        });
      }

      doc.save(`FleetIQ_${reportId}_report.pdf`);
    } finally {
      setGenerating(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Executive PDF Reports</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Generate downloadable PDF reports grounded in live database analytics and ML predictions
        </p>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {REPORTS.map((r) => (
          <div key={r.id} className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
                <FileText size={20} />
              </div>
              <h3 className="font-bold text-base">{r.title}</h3>
              <p className="text-xs text-slate-400">{r.desc}</p>
            </div>
            <button
              onClick={() => generatePdf(r.id, r.title)}
              disabled={generating === r.id}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Download size={15} /> {generating === r.id ? 'Generating PDF...' : 'Download PDF'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
