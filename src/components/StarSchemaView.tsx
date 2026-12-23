import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  DIM_CINEMA,
  DIM_FILM,
  DIM_TIME,
  EtlResult,
  formatCurrency,
} from '../data/cinemaData';

interface StarSchemaViewProps {
  etlResult: EtlResult;
}

type TableId = 'fact_sales' | 'dim_film' | 'dim_cinema' | 'dim_time';

const TABLES: Record<
  TableId,
  {
    name: string;
    grain: string;
    columns: Array<{ name: string; type: string; key: string }>;
  }
> = {
  fact_sales: {
    name: 'fact_sales',
    grain: '1 row per show (date × screen × time slot)',
    columns: [
      { name: 'sale_key', type: 'Identifier', key: 'Primary Key' },
      { name: 'film_key', type: 'Reference', key: 'Links to Film' },
      { name: 'cinema_key', type: 'Reference', key: 'Links to Cinema' },
      { name: 'time_key', type: 'Reference', key: 'Links to Time Slot' },
      { name: 'show_date', type: 'Date', key: '—' },
      { name: 'hall_code', type: 'Text', key: '—' },
      { name: 'hall_seats', type: 'Number', key: '—' },
      { name: 'tickets_sold', type: 'Number', key: '—' },
      { name: 'ticket_revenue_inr', type: 'Currency (₹)', key: '—' },
      { name: 'snack_revenue_inr', type: 'Currency (₹)', key: '—' },
    ],
  },
  dim_film: {
    name: 'dim_film',
    grain: '1 row per canonical Prabhas film',
    columns: [
      { name: 'film_key', type: 'Identifier', key: 'Primary Key' },
      { name: 'canonical_title', type: 'Text', key: '—' },
      { name: 'genre', type: 'Text', key: '—' },
      { name: 'rating', type: 'CBFC', key: '—' },
      { name: 'runtime_min', type: 'Minutes', key: '—' },
    ],
  },
  dim_cinema: {
    name: 'dim_cinema',
    grain: '1 row per Hyderabad multiplex (45 total screens)',
    columns: [
      { name: 'cinema_key', type: 'Identifier', key: 'Primary Key' },
      { name: 'cinema_name', type: 'Text', key: '—' },
      { name: 'locality', type: 'Text', key: '—' },
      { name: 'hall_count', type: 'Number', key: '—' },
      { name: 'total_seats', type: 'Number', key: '—' },
    ],
  },
  dim_time: {
    name: 'dim_time',
    grain: '1 row per daily show time slot',
    columns: [
      { name: 'time_key', type: 'Identifier', key: 'Primary Key' },
      { name: 'slot_label', type: 'Text', key: '—' },
      { name: 'daypart', type: 'Category', key: '—' },
      { name: 'ticket_price_inr', type: 'Currency (₹)', key: '—' },
    ],
  },
};

export const StarSchemaView: React.FC<StarSchemaViewProps> = ({ etlResult }) => {
  const [selected, setSelected] = useState<TableId>('fact_sales');
  const meta = TABLES[selected];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Star Schema</h1>
        <p className="mt-1 text-sm text-slate-600">
          Visual model linking one central sales table with film, cinema, and time slot dimensions. Select any table to inspect its structure and records.
        </p>
      </div>

      {/* Visual Star Schema Hub-and-Spoke Diagram */}
      <div className="bg-white border border-slate-200 rounded-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">Relationship Diagram</h2>
          <span className="text-xs text-slate-500">One-to-Many relationships (1 : N)</span>
        </div>

        <div className="relative min-h-[340px] flex items-center justify-center py-2">
          {/* Connector lines on sm+ screens */}
          <svg
            className="hidden sm:block absolute inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 800 340"
            preserveAspectRatio="none"
          >
            <line x1="270" y1="88" x2="360" y2="145" stroke="#94A3B8" strokeWidth="1.75" strokeDasharray="5 4" />
            <line x1="530" y1="88" x2="440" y2="145" stroke="#94A3B8" strokeWidth="1.75" strokeDasharray="5 4" />
            <line x1="400" y1="215" x2="400" y2="255" stroke="#94A3B8" strokeWidth="1.75" strokeDasharray="5 4" />
            <text x="296" y="114" fill="#64748B" fontSize="11" fontFamily="DM Sans">1 : N</text>
            <text x="480" y="114" fill="#64748B" fontSize="11" fontFamily="DM Sans">1 : N</text>
            <text x="412" y="240" fill="#64748B" fontSize="11" fontFamily="DM Sans">1 : N</text>
          </svg>

          <div className="relative z-10 w-full max-w-[680px] grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-y-10">
            {/* dim_film */}
            <button
              onClick={() => setSelected('dim_film')}
              className={`text-left p-4 rounded-md border transition-colors cursor-pointer ${
                selected === 'dim_film'
                  ? 'bg-slate-50 border-[#1E3A5F] ring-2 ring-[#1E3A5F]/20'
                  : 'bg-white border-slate-200 hover:border-slate-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">Film Table</span>
                <span className="text-xs text-slate-500 tabular-nums">{DIM_FILM.length} films</span>
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Standardized Prabhas film names, genre, CBFC rating, runtime
              </div>
            </button>

            {/* dim_cinema */}
            <button
              onClick={() => setSelected('dim_cinema')}
              className={`text-left p-4 rounded-md border transition-colors cursor-pointer ${
                selected === 'dim_cinema'
                  ? 'bg-slate-50 border-[#1E3A5F] ring-2 ring-[#1E3A5F]/20'
                  : 'bg-white border-slate-200 hover:border-slate-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">Cinema Table</span>
                <span className="text-xs text-slate-500 tabular-nums">{DIM_CINEMA.length} sites</span>
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Hyderabad localities, screen counts (45 total), seat capacity
              </div>
            </button>

            {/* fact_sales (center) */}
            <div className="sm:col-span-2 flex justify-center">
              <button
                onClick={() => setSelected('fact_sales')}
                className={`w-full sm:w-96 text-left p-5 rounded-md border transition-colors cursor-pointer ${
                  selected === 'fact_sales'
                    ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] ring-2 ring-[#1E3A5F]/30'
                    : 'bg-[#1E3A5F] text-white border-[#1E3A5F] hover:bg-[#162C49]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-semibold">Central Sales Fact Table</span>
                  <span className="text-xs text-slate-200 tabular-nums">
                    {etlResult.totalShows.toLocaleString('en-IN')} shows
                  </span>
                </div>
                <div className="mt-1.5 text-xs text-slate-200">
                  Tickets sold · Ticket revenue (₹) · Matched snack revenue (₹) · Income per seat
                </div>
              </button>
            </div>

            {/* dim_time (bottom center) */}
            <div className="sm:col-span-2 flex justify-center">
              <button
                onClick={() => setSelected('dim_time')}
                className={`w-full sm:w-80 text-left p-4 rounded-md border transition-colors cursor-pointer ${
                  selected === 'dim_time'
                    ? 'bg-slate-50 border-[#1E3A5F] ring-2 ring-[#1E3A5F]/20'
                    : 'bg-white border-slate-200 hover:border-slate-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">Time Slot Table</span>
                  <span className="text-xs text-slate-500 tabular-nums">{DIM_TIME.length} slots</span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  10:00 Morning through 23:30 Late Night · Dayparts &amp; base ticket slab
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Data Flow Summary (replaces code block) */}
      <div className="bg-white border border-slate-200 rounded-md p-5">
        <h2 className="text-base font-semibold text-slate-900 mb-4">
          How Records Join Together
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3 items-stretch text-xs">
          <div className="md:col-span-2 p-4 rounded-md bg-slate-50 border border-slate-200">
            <div className="font-semibold text-slate-900">1. Match Film Name</div>
            <p className="mt-1 text-slate-600 leading-relaxed">
              Every messy branch spelling is mapped to one official Prabhas title in the Film Table.
            </p>
          </div>
          <div className="hidden md:flex items-center justify-center text-slate-400">
            <ArrowRight className="w-4 h-4" />
          </div>
          <div className="md:col-span-2 p-4 rounded-md bg-slate-50 border border-slate-200">
            <div className="font-semibold text-slate-900">2. Attach Snack Bills</div>
            <p className="mt-1 text-slate-600 leading-relaxed">
              Each concession bill is linked to the screening running in the same cinema within the bill-time window.
            </p>
          </div>
          <div className="hidden md:flex items-center justify-center text-slate-400">
            <ArrowRight className="w-4 h-4" />
          </div>
          <div className="md:col-span-1 p-4 rounded-md bg-[#FEF3C7]/60 border border-[#FDE68A]">
            <div className="font-semibold text-[#78350F]">3. Sum Once</div>
            <p className="mt-1 text-[#78350F]/90 leading-relaxed">
              Combined ₹ per seat with no duplicates.
            </p>
          </div>
        </div>
      </div>

      {/* Selected Table Structure + Live Sample Rows */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-md p-5">
          <div className="text-base font-semibold text-slate-900">{meta.name}</div>
          <div className="text-xs text-slate-500 mt-0.5 mb-3">Grain: {meta.grain}</div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-2 font-semibold">Field</th>
                <th className="py-2 px-2 font-semibold">Type</th>
                <th className="py-2 pl-2 font-semibold">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {meta.columns.map((c) => (
                <tr key={c.name}>
                  <td className="py-2 pr-2 font-medium text-slate-900">{c.name}</td>
                  <td className="py-2 px-2 text-slate-500">{c.type}</td>
                  <td className="py-2 pl-2 text-[#1E3A5F]">{c.key}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-md p-5 overflow-x-auto clean-scroll">
          <div className="text-base font-semibold text-slate-900 mb-3">
            Live Sample Records
          </div>
          {selected === 'fact_sales' && (
            <table className="w-full min-w-[540px] text-left border-collapse text-xs tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Film</th>
                  <th className="py-2 px-3 font-semibold">Slot</th>
                  <th className="py-2 px-3 font-semibold text-right">Tickets</th>
                  <th className="py-2 px-3 font-semibold text-right">Ticket ₹</th>
                  <th className="py-2 pl-3 font-semibold text-right">Snack ₹</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {etlResult.factSales.slice(0, 7).map((r) => (
                  <tr key={r.saleKey}>
                    <td className="py-2 pr-3 font-medium text-slate-900">{r.canonicalTitle}</td>
                    <td className="py-2 px-3 text-slate-600">{r.slotKey}</td>
                    <td className="py-2 px-3 text-right font-mono">{r.ticketsSold}</td>
                    <td className="py-2 px-3 text-right font-mono">{formatCurrency(r.ticketRevenue, 0)}</td>
                    <td className="py-2 pl-3 text-right font-mono text-[#B45309]">{formatCurrency(r.snackRevenue, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selected === 'dim_film' && (
            <table className="w-full min-w-[440px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Film Title</th>
                  <th className="py-2 px-3 font-semibold">Rating</th>
                  <th className="py-2 pl-3 font-semibold text-right">Runtime (min)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {DIM_FILM.map((f) => (
                  <tr key={f.filmKey}>
                    <td className="py-2 pr-3 font-medium text-slate-900">{f.canonicalTitle}</td>
                    <td className="py-2 px-3 text-slate-700">{f.rating}</td>
                    <td className="py-2 pl-3 font-mono text-right">{f.runtimeMin}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selected === 'dim_cinema' && (
            <table className="w-full min-w-[440px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Cinema Name</th>
                  <th className="py-2 px-3 font-semibold">Locality</th>
                  <th className="py-2 pl-3 font-semibold text-right">Screens</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {DIM_CINEMA.map((c) => (
                  <tr key={c.cinemaKey}>
                    <td className="py-2 pr-3 font-medium text-slate-900">{c.cinemaName}</td>
                    <td className="py-2 px-3 text-slate-600">{c.cityZone}</td>
                    <td className="py-2 pl-3 font-mono text-right">{c.hallCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selected === 'dim_time' && (
            <table className="w-full min-w-[440px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Slot</th>
                  <th className="py-2 px-3 font-semibold">Daypart</th>
                  <th className="py-2 pl-3 font-semibold text-right">Base Ticket ₹</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {DIM_TIME.map((t) => (
                  <tr key={t.timeKey}>
                    <td className="py-2 pr-3 font-medium text-slate-900">{t.slotLabel}</td>
                    <td className="py-2 px-3 text-slate-600">{t.daypart}</td>
                    <td className="py-2 pl-3 font-mono text-right">{formatCurrency(t.ticketPriceBase, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
