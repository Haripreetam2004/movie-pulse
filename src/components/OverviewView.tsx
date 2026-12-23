import React, { useMemo, useState } from 'react';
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
import { AlertTriangle } from 'lucide-react';
import {
  DIM_CINEMA,
  DIM_FILM,
  DIM_TIME,
  EtlResult,
  formatCompactInr,
  formatCurrency,
  formatNumber,
} from '../data/cinemaData';

interface OverviewViewProps {
  etlResult: EtlResult;
  onNavigate: (tab: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({ etlResult, onNavigate }) => {
  const [selectedCinema, setSelectedCinema] = useState<string>('ALL');

  const filteredSales = useMemo(() => {
    if (selectedCinema === 'ALL') return etlResult.factSales;
    return etlResult.factSales.filter((row) => row.cinemaKey === selectedCinema);
  }, [etlResult.factSales, selectedCinema]);

  const kpis = useMemo(() => {
    const seats = filteredSales.reduce((s, r) => s + r.hallSeats, 0);
    const tickets = filteredSales.reduce((s, r) => s + r.ticketsSold, 0);
    const ticketRev = filteredSales.reduce((s, r) => s + r.ticketRevenue, 0);
    const snackRev = filteredSales.reduce((s, r) => s + r.snackRevenue, 0);
    const totalRev = ticketRev + snackRev;
    return {
      seats,
      tickets,
      ticketRev,
      snackRev,
      totalRev,
      occ: seats > 0 ? (tickets / seats) * 100 : 0,
      ips: seats > 0 ? totalRev / seats : 0,
      tps: seats > 0 ? ticketRev / seats : 0,
      sps: seats > 0 ? snackRev / seats : 0,
      snackShare: totalRev > 0 ? (snackRev / totalRev) * 100 : 0,
      shows: filteredSales.length,
    };
  }, [filteredSales]);

  const slotChartData = useMemo(() => {
    return DIM_TIME.map((t) => {
      const rows = filteredSales.filter((r) => r.slotKey === t.slotKey);
      const seats = rows.reduce((s, r) => s + r.hallSeats, 0);
      const ticketRev = rows.reduce((s, r) => s + r.ticketRevenue, 0);
      const snackRev = rows.reduce((s, r) => s + r.snackRevenue, 0);
      return {
        slot: t.slotKey,
        ticketPerSeat: seats > 0 ? Number((ticketRev / seats).toFixed(2)) : 0,
        snackPerSeat: seats > 0 ? Number((snackRev / seats).toFixed(2)) : 0,
      };
    });
  }, [filteredSales]);

  const matrixMap = useMemo(() => {
    const map = new Map<string, { seats: number; tickets: number; totalRev: number; shows: number }>();
    for (const r of filteredSales) {
      if (r.filmKey === 'UNMAPPED') continue;
      const key = `${r.filmKey}|${r.slotKey}`;
      const curr = map.get(key) || { seats: 0, tickets: 0, totalRev: 0, shows: 0 };
      curr.seats += r.hallSeats;
      curr.tickets += r.ticketsSold;
      curr.totalRev += r.totalRevenue;
      curr.shows += 1;
      map.set(key, curr);
    }
    return map;
  }, [filteredSales]);

  const getCellClass = (ips: number) => {
    if (ips >= 370) return 'bg-[#DCFCE7] text-[#14532D]';
    if (ips >= 255) return 'bg-[#E0F2FE] text-[#0C4A6E]';
    if (ips >= 145) return 'bg-[#FEF3C7] text-[#78350F]';
    return 'bg-[#FEE2E2] text-[#7F1D1D]';
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Income per Seat by Time Slot
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Prabhas movies · Ticket &amp; F&amp;B sales across 45 Hyderabad screens (Mon 14 Dec – Sun 20 Dec 2026)
          </p>
        </div>

        <select
          aria-label="Filter by Hyderabad cinema"
          value={selectedCinema}
          onChange={(e) => setSelectedCinema(e.target.value)}
          className="h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
        >
          <option value="ALL">All Hyderabad Locations (45 Screens)</option>
          {DIM_CINEMA.map((c) => (
            <option key={c.cinemaKey} value={c.cinemaKey}>
              {c.cinemaName} ({c.hallCount} Screens)
            </option>
          ))}
        </select>
      </div>

      {/* Warning banner only when variance exceeds target */}
      {(!etlResult.isWithinTarget || etlResult.unmappedFilmShows > 0) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
            <span>
              Variance is <strong>{etlResult.totalVariancePct.toFixed(2)}%</strong> (target &le; 0.50%). Check ETL mappings or bill-time window.
            </span>
          </div>
          <button
            onClick={() => onNavigate('etl')}
            className="text-xs font-semibold underline underline-offset-2 whitespace-nowrap cursor-pointer"
          >
            Open ETL
          </button>
        </div>
      )}

      {/* 4 Clean KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-md divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Income per Seat</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {formatCurrency(kpis.ips, 0)}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {formatCurrency(kpis.tps, 0)} ticket · {formatCurrency(kpis.sps, 0)} snack
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Combined Revenue</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {formatCompactInr(kpis.totalRev)}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {formatNumber(kpis.shows)} shows · {formatNumber(kpis.tickets)} tickets
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Seat Occupancy</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {kpis.occ.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {formatNumber(kpis.seats)} seats offered
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Snack Share</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#B45309]">
            {kpis.snackShare.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {formatCompactInr(kpis.snackRev)} matched by bill time
          </div>
        </div>
      </div>

      {/* Stacked Ticket vs Snack Revenue per Seat by Time Slot */}
      <div className="bg-white border border-slate-200 rounded-md p-5">
        <h2 className="text-base font-semibold text-slate-900">
          Ticket vs. Snack Income per Seat by Time Slot
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-4">
          Combined revenue per offered seat across all six daily show times
        </p>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={slotChartData} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="slot"
                tick={{ fill: '#475569', fontSize: 12 }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `₹${v}`}
                tick={{ fill: '#475569', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value, name) => [
                  formatCurrency(Number(value), 2),
                  name === 'ticketPerSeat' ? 'Ticket / Seat' : 'Snack / Seat',
                ]}
                labelFormatter={(lbl) => `Show Time: ${lbl}`}
                contentStyle={{
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  fontSize: '12px',
                  backgroundColor: '#FFFFFF',
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                formatter={(v) => (v === 'ticketPerSeat' ? 'Ticket / Seat (₹)' : 'Snack / Seat (₹)')}
              />
              <Bar dataKey="ticketPerSeat" stackId="a" fill="#1E3A5F" maxBarSize={56} />
              <Bar dataKey="snackPerSeat" stackId="a" fill="#D97706" radius={[4, 4, 0, 0]} maxBarSize={56} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Simple Film × Time Slot Income per Seat Table */}
      <div className="bg-white border border-slate-200 rounded-md p-5">
        <h2 className="text-base font-semibold text-slate-900">
          Film &times; Time Slot Income per Seat (₹)
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-4">
          Spot low-yield evening shows (red) like <em>Radhe Shyam</em> and <em>Saaho</em> vs. high-yield slots (green) for <em>Kalki 2898 AD</em>, <em>Salaar: Part 1</em>, and <em>Baahubali 2</em>.
        </p>

        <div className="overflow-x-auto clean-scroll">
          <table className="w-full min-w-[660px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4 text-left font-semibold w-44">Film</th>
                {DIM_TIME.map((t) => (
                  <th key={t.slotKey} className="py-2.5 px-1.5 text-center font-semibold">
                    {t.slotKey}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {DIM_FILM.map((film) => (
                <tr key={film.filmKey}>
                  <td className="py-2 pr-4 font-medium text-slate-900">{film.canonicalTitle}</td>
                  {DIM_TIME.map((slot) => {
                    const cell = matrixMap.get(`${film.filmKey}|${slot.slotKey}`);
                    if (!cell || cell.shows === 0) {
                      return (
                        <td key={slot.slotKey} className="p-1.5 text-center text-slate-300">
                          —
                        </td>
                      );
                    }
                    const ips = cell.totalRev / cell.seats;
                    const occ = (cell.tickets / cell.seats) * 100;
                    return (
                      <td key={slot.slotKey} className="p-1.5">
                        <div className={`rounded py-2 px-1 text-center tabular-nums ${getCellClass(ips)}`}>
                          <div className="font-mono font-semibold">{formatCurrency(ips, 0)}</div>
                          <div className="text-[11px] opacity-80">{occ.toFixed(0)}% full</div>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
