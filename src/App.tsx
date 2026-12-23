import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  FilmAliasRule,
  getRawDataset,
  runEtlPipeline,
  TOTAL_HALLS,
} from './data/cinemaData';
import { OverviewView } from './components/OverviewView';
import { EtlPipelineView } from './components/EtlPipelineView';
import { StarSchemaView } from './components/StarSchemaView';
import { ValidationView } from './components/ValidationView';

type TabId = 'dashboard' | 'etl' | 'schema' | 'validation';

const NAV_ITEMS: Array<{ id: TabId; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'etl', label: 'ETL' },
  { id: 'schema', label: 'Star Schema' },
  { id: 'validation', label: 'Validation' },
];

export default function App() {
  const rawDataset = useMemo(() => getRawDataset(), []);
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');

  const [aliasRules, setAliasRules] = useState<FilmAliasRule[]>(() => rawDataset.initialAliasRules);
  const [beforeShowMin, setBeforeShowMin] = useState(45);
  const [afterShowMin, setAfterShowMin] = useState(20);

  const etlResult = useMemo(
    () => runEtlPipeline(aliasRules, beforeShowMin, afterShowMin),
    [aliasRules, beforeShowMin, afterShowMin]
  );

  const handleToggleAlias = (id: string) => {
    setAliasRules((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));
  };

  const handleResetEtl = () => {
    setAliasRules((prev) => prev.map((r) => ({ ...r, enabled: true })));
    setBeforeShowMin(45);
    setAfterShowMin(20);
  };

  const handleExportCsv = () => {
    const header = [
      'sale_key',
      'date',
      'cinema_key',
      'hall_code',
      'slot',
      'canonical_film',
      'hall_seats',
      'tickets_sold',
      'ticket_revenue_inr',
      'snack_revenue_inr',
      'total_revenue_inr',
      'income_per_seat_inr',
    ].join(',');
    const rows = etlResult.factSales.map((r) =>
      [
        r.saleKey,
        r.dateStr,
        r.cinemaKey,
        r.hallCode,
        r.slotKey,
        `"${r.canonicalTitle.replace(/"/g, '""')}"`,
        r.hallSeats,
        r.ticketsSold,
        r.ticketRevenue.toFixed(2),
        r.snackRevenue.toFixed(2),
        r.totalRevenue.toFixed(2),
        r.incomePerSeat.toFixed(2),
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hyderabad_cinema_sales_inr.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const navigate = (tab: string) => {
    if (tab === 'dashboard' || tab === 'etl' || tab === 'schema' || tab === 'validation') {
      setActiveTab(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#0F172A]">
      {/* Simple 3-zone top bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <button
            onClick={() => navigate('dashboard')}
            className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            CinemaPulse
          </button>

          <nav className="flex items-center gap-4 sm:gap-7 overflow-x-auto clean-scroll" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#1E3A5F] text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] rounded-md hover:bg-[#162C49] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
            <span className="sm:hidden">CSV</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1160px] w-full mx-auto px-4 sm:px-6 py-7">
        {activeTab === 'dashboard' && (
          <OverviewView etlResult={etlResult} onNavigate={navigate} />
        )}
        {activeTab === 'etl' && (
          <EtlPipelineView
            aliasRules={aliasRules}
            onToggleAlias={handleToggleAlias}
            onReset={handleResetEtl}
            beforeShowMin={beforeShowMin}
            afterShowMin={afterShowMin}
            onChangeWindow={(b, a) => {
              setBeforeShowMin(b);
              setAfterShowMin(a);
            }}
            etlResult={etlResult}
          />
        )}
        {activeTab === 'schema' && <StarSchemaView etlResult={etlResult} />}
        {activeTab === 'validation' && (
          <ValidationView etlResult={etlResult} onNavigate={navigate} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Hyderabad Multiplex Chain · {TOTAL_HALLS} Screens · INR (₹)</span>
          <span className="font-mono tabular-nums">
            Reconciliation Variance: {etlResult.totalVariancePct.toFixed(2)}%
          </span>
        </div>
      </footer>
    </div>
  );
}
