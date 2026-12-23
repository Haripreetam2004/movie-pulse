import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  DAYS,
  EtlResult,
  formatCompactInr,
  formatCurrency,
  getRawDataset,
} from '../data/cinemaData';

interface ValidationViewProps {
  etlResult: EtlResult;
  onNavigate: (tab: string) => void;
}

export const ValidationView: React.FC<ValidationViewProps> = ({ etlResult, onNavigate }) => {
  const dataset = getRawDataset();

  const dailyData = useMemo(() => {
    return DAYS.map((day) => {
      const srcTicket = dataset.rawShows
        .filter((s) => s.dateStr === day.dateStr)
        .reduce((acc, s) => acc + s.ticketRevenue, 0);
      const srcSnack = dataset.rawSnackBills
        .filter((b) => b.dateStr === day.dateStr)
        .reduce((acc, b) => acc + b.snackRevenue, 0);
      const mdlTicket = etlResult.factSales
        .filter((r) => r.dateStr === day.dateStr && r.filmKey !== 'UNMAPPED')
        .reduce((acc, r) => acc + r.ticketRevenue, 0);
      const mdlSnack = etlResult.factSales
        .filter((r) => r.dateStr === day.dateStr)
        .reduce((acc, r) => acc + r.snackRevenue, 0);
      return {
        day: day.shortLabel,
        sourceTotal: srcTicket + srcSnack,
        modelTotal: mdlTicket + mdlSnack,
      };
    });
  }, [dataset.rawShows, dataset.rawSnackBills, etlResult.factSales]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Validation &amp; Reconciliation
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Compares one full week of raw source sales against the unified star schema model (target variance &le; 0.50%).
        </p>
      </div>

      {/* Pass / Fail Banner */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-md border text-sm ${
          etlResult.isWithinTarget
            ? 'bg-emerald-50 border-emerald-200 text-[#14532D]'
            : 'bg-red-50 border-red-200 text-[#7F1D1D]'
        }`}
      >
        <div className="flex items-center gap-2.5 font-medium">
          {etlResult.isWithinTarget ? (
            <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-[#B91C1C] shrink-0" />
          )}
          <span>
            {etlResult.isWithinTarget
              ? `PASS — ${etlResult.totalVariancePct.toFixed(2)}% variance (within 0.50% target) · Automated 06:00 AM IST run`
              : `FAIL — ${etlResult.totalVariancePct.toFixed(2)}% variance (exceeds 0.50% target)`}
          </span>
        </div>
        {!etlResult.isWithinTarget && (
          <button
            onClick={() => onNavigate('etl')}
            className="text-xs font-semibold underline underline-offset-2 whitespace-nowrap cursor-pointer"
          >
            Fix in ETL
          </button>
        )}
      </div>

      {/* Reconciliation Table + Daily Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-md p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-3">
            One-Week Source vs. Model Totals (INR)
          </h2>
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-2 font-semibold">Stream</th>
                <th className="py-2 px-2 font-semibold text-right">Source</th>
                <th className="py-2 px-2 font-semibold text-right">Model</th>
                <th className="py-2 pl-2 font-semibold text-right">Var</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              <tr>
                <td className="py-3 pr-2 font-sans text-slate-900">Tickets</td>
                <td className="py-3 px-2 text-right">{formatCurrency(etlResult.totalSourceTicketRevenue, 0)}</td>
                <td className="py-3 px-2 text-right">{formatCurrency(etlResult.totalModelTicketRevenue, 0)}</td>
                <td className="py-3 pl-2 text-right">{etlResult.ticketVariancePct.toFixed(2)}%</td>
              </tr>
              <tr>
                <td className="py-3 pr-2 font-sans text-slate-900">Snacks</td>
                <td className="py-3 px-2 text-right">{formatCurrency(etlResult.totalSourceSnackRevenue, 0)}</td>
                <td className="py-3 px-2 text-right">{formatCurrency(etlResult.totalModelSnackRevenue, 0)}</td>
                <td className="py-3 pl-2 text-right">{etlResult.snackVariancePct.toFixed(2)}%</td>
              </tr>
              <tr className="bg-slate-50 font-semibold">
                <td className="py-3 pr-2 font-sans text-slate-900">Total</td>
                <td className="py-3 px-2 text-right">{formatCurrency(etlResult.totalSourceRevenue, 0)}</td>
                <td className="py-3 px-2 text-right">{formatCurrency(etlResult.totalModelRevenue, 0)}</td>
                <td
                  className={`py-3 pl-2 text-right ${
                    etlResult.isWithinTarget ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {etlResult.totalVariancePct.toFixed(2)}%
                </td>
              </tr>
            </tbody>
          </table>
          <div className="mt-4 text-xs text-slate-500">
            Turnaround: <strong>Daily 06:00 AM IST</strong> (replaced 3-day manual spreadsheet prep).
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-md p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-3">
            Daily Alignment (Mon – Sun)
          </h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} margin={{ top: 4, right: 6, left: -4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#475569', fontSize: 12 }} axisLine={{ stroke: '#CBD5E1' }} tickLine={false} />
                <YAxis tickFormatter={(v) => formatCompactInr(Number(v))} tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value, name) => [
                    formatCurrency(Number(value), 0),
                    name === 'sourceTotal' ? 'Source' : 'Model',
                  ]}
                  contentStyle={{ borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} formatter={(v) => (v === 'sourceTotal' ? 'Source' : 'Model')} />
                <Bar dataKey="sourceTotal" fill="#94A3B8" radius={[3, 3, 0, 0]} maxBarSize={22} />
                <Bar dataKey="modelTotal" fill="#1E3A5F" radius={[3, 3, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
