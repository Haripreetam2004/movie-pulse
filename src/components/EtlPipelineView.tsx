import React from 'react';
import { ArrowRight, RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { EtlResult, FilmAliasRule, formatCurrency } from '../data/cinemaData';

interface EtlPipelineViewProps {
  aliasRules: FilmAliasRule[];
  onToggleAlias: (id: string) => void;
  onReset: () => void;
  beforeShowMin: number;
  afterShowMin: number;
  onChangeWindow: (before: number, after: number) => void;
  etlResult: EtlResult;
}

export const EtlPipelineView: React.FC<EtlPipelineViewProps> = ({
  aliasRules,
  onToggleAlias,
  onReset,
  beforeShowMin,
  afterShowMin,
  onChangeWindow,
  etlResult,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            ETL &amp; Bill-Time Matching
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Standardize branch film names using the master list and match daily snack POS bills to shows by timestamp.
          </p>
        </div>

        <button
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Defaults
        </button>
      </div>

      {/* Simple 3-step grain alignment flow */}
      <div className="bg-white border border-slate-200 rounded-md p-5">
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3 items-center text-xs">
          <div className="md:col-span-2 p-3.5 rounded bg-slate-50 border border-slate-200">
            <div className="font-semibold text-[#1E3A5F]">Ticket Source (Show Grain)</div>
            <div className="mt-1 text-slate-600">1 row per show · messy film names across branches</div>
          </div>
          <div className="hidden md:flex justify-center text-slate-400">
            <ArrowRight className="w-4 h-4" />
          </div>
          <div className="md:col-span-2 p-3.5 rounded bg-slate-50 border border-slate-200">
            <div className="font-semibold text-[#B45309]">Snack Source (Day → Bill Time)</div>
            <div className="mt-1 text-slate-600">Individual POS bill timestamps matched to active show</div>
          </div>
          <div className="hidden md:flex justify-center text-slate-400">
            <ArrowRight className="w-4 h-4" />
          </div>
          <div className="md:col-span-1 p-3.5 rounded bg-[#1E3A5F] text-white text-center font-mono font-semibold">
            fact_sales
          </div>
        </div>
      </div>

      {/* Bill-Time Window Control */}
      <div className="bg-white border border-slate-200 rounded-md p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Bill-Time Matching Window</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Match concession bills placed relative to each show start time
            </p>
          </div>
          <div
            className={`inline-flex items-center gap-1.5 text-xs font-mono font-medium ${
              etlResult.isWithinTarget ? 'text-[#15803D]' : 'text-[#B91C1C]'
            }`}
          >
            {etlResult.isWithinTarget ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>
              Variance: {etlResult.totalVariancePct.toFixed(2)}% (target &le; 0.50%)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-4 border-b border-slate-200">
          <label className="block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Before Show Start</span>
              <span className="font-mono tabular-nums">&minus;{beforeShowMin} min</span>
            </div>
            <input
              type="range"
              min={5}
              max={60}
              step={5}
              value={beforeShowMin}
              onChange={(e) => onChangeWindow(Number(e.target.value), afterShowMin)}
              className="mt-2.5 w-full accent-slider"
            />
          </label>
          <label className="block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>After Show Start</span>
              <span className="font-mono tabular-nums">+{afterShowMin} min</span>
            </div>
            <input
              type="range"
              min={0}
              max={40}
              step={5}
              value={afterShowMin}
              onChange={(e) => onChangeWindow(beforeShowMin, Number(e.target.value))}
              className="mt-2.5 w-full accent-slider"
            />
          </label>
        </div>

        <div className="mt-3 overflow-x-auto clean-scroll">
          <table className="w-full min-w-[640px] text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-semibold">Bill ID</th>
                <th className="py-2 px-3 font-semibold">Cinema</th>
                <th className="py-2 px-3 font-semibold">Bill Time</th>
                <th className="py-2 px-3 font-semibold text-right">Amount</th>
                <th className="py-2 px-3 font-semibold">Matched Show</th>
                <th className="py-2 pl-3 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {etlResult.sampleMatchedBills.slice(0, 10).map((b) => (
                <tr key={b.billId}>
                  <td className="py-2 pr-3 font-mono text-slate-700">{b.billId}</td>
                  <td className="py-2 px-3 text-slate-700">{b.cinemaName}</td>
                  <td className="py-2 px-3 font-mono tabular-nums text-slate-900">{b.billTimeStr}</td>
                  <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-900">
                    {formatCurrency(b.snackRevenue, 0)}
                  </td>
                  <td className="py-2 px-3 text-slate-700">
                    {b.status === 'Matched'
                      ? `${b.matchedFilm} (${b.matchedSlot}) · ${b.offsetMin! >= 0 ? `+${b.offsetMin}` : b.offsetMin}m`
                      : b.status === 'Outside Window'
                      ? `Offset ${b.offsetMin! >= 0 ? `+${b.offsetMin}` : b.offsetMin}m`
                      : 'No active screening'}
                  </td>
                  <td
                    className={`py-2 pl-3 text-right font-medium ${
                      b.status === 'Matched'
                        ? 'text-[#15803D]'
                        : b.status === 'Outside Window'
                        ? 'text-[#B91C1C]'
                        : 'text-[#B45309]'
                    }`}
                  >
                    {b.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Master Film List Alias Mapping */}
      <div className="bg-white border border-slate-200 rounded-md p-5">
        <div className="mb-3">
          <h2 className="text-base font-semibold text-slate-900">
            Master Film List Mapping (Prabhas Films)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Toggle any rule to see how unmapped spellings affect reconciliation totals
          </p>
        </div>

        <div className="overflow-x-auto clean-scroll max-h-80">
          <table className="w-full min-w-[600px] text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-white border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-semibold">Cinema</th>
                <th className="py-2 px-3 font-semibold">Raw Name</th>
                <th className="py-2 px-3 font-semibold">Master Title</th>
                <th className="py-2 px-3 font-semibold text-right">Shows</th>
                <th className="py-2 pl-3 font-semibold text-right">Rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {aliasRules.map((rule) => (
                <tr key={rule.id}>
                  <td className="py-2 pr-3 text-slate-700">{rule.cinemaName}</td>
                  <td className="py-2 px-3 font-mono text-slate-800">{rule.rawName}</td>
                  <td className="py-2 px-3 font-medium text-slate-900">
                    {rule.enabled ? rule.canonicalTitle : <span className="text-[#B91C1C]">Unmapped</span>}
                  </td>
                  <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700">
                    {rule.recordCount}
                  </td>
                  <td className="py-2 pl-3 text-right">
                    <button
                      onClick={() => onToggleAlias(rule.id)}
                      className={`px-2.5 py-0.5 text-[11px] font-medium rounded border cursor-pointer ${
                        rule.enabled
                          ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
                          : 'bg-red-50 text-[#B91C1C] border-red-200'
                      }`}
                    >
                      {rule.enabled ? 'On' : 'Off'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
