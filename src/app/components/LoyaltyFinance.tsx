// Loyalty → Finance: view only. Deliberately neutral, corporate styling (slate palette)
// so it reads as a finance ledger rather than a marketing dashboard.
import { useMemo, useState } from 'react';
import { Download, Search, ChevronLeft, ChevronRight, ArrowUpDown } from 'lucide-react';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from './ui/sheet';
import { FranchiseSummary, ZONES, dataBounds, getFranchiseSummaries, isoDate, regionsIn } from '../utils/financeStore';

const PAGE = 25;
const num = (n: number) => n.toLocaleString('en-PK');

type SortKey = 'unitsSold' | 'salesValue' | 'pointsAllocated' | 'pointsRedeemed';
const COLUMNS: { key: SortKey; label: string }[] = [
  { key: 'unitsSold', label: 'Units sold' },
  { key: 'salesValue', label: 'Sales (PKR)' },
  { key: 'pointsAllocated', label: 'Points allocated' },
  { key: 'pointsRedeemed', label: 'Points redeemed' },
];

function Btn({ children, onClick, disabled, label }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; label?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label}
      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed">
      {children}
    </button>
  );
}

function download(rows: Record<string, string | number>[], filename: string) {
  if (!rows.length) return;
  const head = Object.keys(rows[0]);
  const csv = [head.join(','), ...rows.map(r => head.map(h => JSON.stringify(r[h])).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = filename;
  a.click();
}

const details = (f: FranchiseSummary, start: string, end: string) => ({
  'Start date': start, 'End date': end, 'Franchise ID': f.franchiseId, Franchise: f.franchise, Zone: f.zone, Region: f.region, District: f.district,
});

const summaryRows = (list: FranchiseSummary[], start: string, end: string) => list.map(f => ({
  ...details(f, start, end), 'Units sold': f.unitsSold, 'Sales value (PKR)': f.salesValue, 'Points allocated': f.pointsAllocated, 'Points redeemed': f.pointsRedeemed,
}));

const productRows = (list: FranchiseSummary[], start: string, end: string) => list.flatMap(f => f.products.map(p => ({
  ...details(f, start, end), SKU: p.sku, Product: p.product, 'Units sold': p.units, 'Sales value (PKR)': p.salesValue, 'Points allocated': p.pointsAllocated,
})));

export function LoyaltyFinance() {
  const bounds = dataBounds();
  const [start, setStart] = useState(() => isoDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1)));
  const [end, setEnd] = useState(bounds.max);
  const [q, setQ] = useState('');
  const [zone, setZone] = useState('all');
  const [region, setRegion] = useState('all');
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'pointsRedeemed', desc: true });
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);

  const error = !start || !end ? 'Select a start date and an end date.'
    : start > end ? 'Start date must be on or before the end date.'
      : start < bounds.min || end > bounds.max ? `Choose dates between ${bounds.min} and ${bounds.max}.` : '';

  const all = useMemo(() => (error ? [] : getFranchiseSummaries(start, end)), [start, end, error]);
  const rows = useMemo(() => all
    .filter(f => (zone === 'all' || f.zone === zone) && (region === 'all' || f.region === region)
      && (!q || `${f.franchise} ${f.franchiseId} ${f.district}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (sort.desc ? b[sort.key] - a[sort.key] : a[sort.key] - b[sort.key])), [all, zone, region, q, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice((page - 1) * PAGE, page * PAGE);
  const open = openId ? all.find(f => f.franchiseId === openId) ?? null : null;
  const sum = (k: SortKey) => rows.reduce((s, f) => s + f[k], 0);

  const kpis = [
    { label: 'Franchises with activity', value: num(rows.length) },
    ...COLUMNS.map(c => ({ label: c.label, value: num(sum(c.key)) })),
  ];

  const selectCls = 'h-9 bg-white border-slate-300 text-slate-800 text-sm';
  const fileRange = `${start}-to-${end}`;

  return (
    <div className="rounded-lg border border-slate-200 bg-white text-slate-900 shadow-sm">
      {/* Header: date range and downloads */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 px-5 pt-5 pb-4 border-b border-slate-200">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Finance · View only</p>
          <h2 className="text-lg font-semibold text-slate-900">Franchise Points Report</h2>
          <p className="text-sm text-slate-500">Products sold, points allocated and points redeemed per franchise.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor="fin-start" className="text-xs text-slate-600">Start date</Label>
            <Input id="fin-start" type="date" value={start} min={bounds.min} max={end || bounds.max} onChange={e => { setStart(e.target.value); setPage(1); }} className="h-9 w-40 bg-white border-slate-300" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="fin-end" className="text-xs text-slate-600">End date</Label>
            <Input id="fin-end" type="date" value={end} min={start || bounds.min} max={bounds.max} onChange={e => { setEnd(e.target.value); setPage(1); }} className="h-9 w-40 bg-white border-slate-300" />
          </div>
          <Btn disabled={!rows.length} onClick={() => download(summaryRows(rows, start, end), `franchise-points-${fileRange}.csv`)}><Download className="size-4" /> Download report</Btn>
          <Btn disabled={!rows.length} onClick={() => download(productRows(rows, start, end), `franchise-products-${fileRange}.csv`)}><Download className="size-4" /> Product-wise</Btn>
        </div>
      </div>
      {error && <p role="alert" className="px-5 py-2 text-sm text-red-700 bg-red-50 border-b border-red-200">{error}</p>}

      {/* Totals */}
      <div className="grid grid-cols-2 md:grid-cols-5 divide-x divide-y md:divide-y-0 divide-slate-200 border-b border-slate-200">
        {kpis.map(k => (
          <div key={k.label} className="px-5 py-4">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{k.label}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-2 px-5 py-3 border-b border-slate-200 bg-slate-50/60">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 size-4 text-slate-400" />
          <Input placeholder="Search franchise name, ID or district…" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} className="pl-9 h-9 bg-white border-slate-300" />
        </div>
        <Select value={zone} onValueChange={v => { setZone(v); setRegion('all'); setPage(1); }}>
          <SelectTrigger className={`${selectCls} lg:w-36`}><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All zones</SelectItem>{ZONES.map(z => <SelectItem key={z} value={z}>{z}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={region} onValueChange={v => { setRegion(v); setPage(1); }}>
          <SelectTrigger className={`${selectCls} lg:w-40`}><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All regions</SelectItem>{regionsIn(zone).map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <th className="text-left font-medium px-5 py-2.5 whitespace-nowrap">Franchise</th>
              <th className="text-left font-medium px-3 py-2.5 whitespace-nowrap">Zone / Region</th>
              {COLUMNS.map(c => (
                <th key={c.key} className="text-right font-medium px-3 py-2.5 whitespace-nowrap">
                  <button type="button" className={`inline-flex items-center gap-1 uppercase tracking-wide hover:text-slate-800 ${sort.key === c.key ? 'text-slate-900' : ''}`}
                    onClick={() => { setSort(s => ({ key: c.key, desc: s.key === c.key ? !s.desc : true })); setPage(1); }}>
                    {c.label} <ArrowUpDown className="size-3" />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.map(f => (
              <tr key={f.franchiseId} className="hover:bg-slate-50 cursor-pointer" onClick={() => setOpenId(f.franchiseId)}>
                <td className="px-5 py-2.5 whitespace-nowrap">
                  <button type="button" className="text-left"><span className="block font-medium text-slate-900">{f.franchise}</span><span className="block text-xs text-slate-500">{f.franchiseId} · {f.district}</span></button>
                </td>
                <td className="px-3 py-2.5 text-xs text-slate-600 whitespace-nowrap">{f.zone} / {f.region}</td>
                {COLUMNS.map(c => <td key={c.key} className="px-3 py-2.5 text-right tabular-nums">{num(f[c.key])}</td>)}
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={6} className="text-center py-12 text-slate-400">{error || 'No franchise activity matches the dates and filters'}</td></tr>}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold">
                <td colSpan={2} className="px-5 py-2.5 text-slate-600">Total ({num(rows.length)} franchises)</td>
                {COLUMNS.map(c => <td key={c.key} className="px-3 py-2.5 text-right tabular-nums">{num(sum(c.key))}</td>)}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 text-sm text-slate-600">
        <span className="tabular-nums">{rows.length ? `${(page - 1) * PAGE + 1}–${Math.min(page * PAGE, rows.length)} of ${num(rows.length)}` : '0 of 0'}</span>
        <div className="flex items-center gap-1">
          <Btn label="Previous page" disabled={page === 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="size-4" /></Btn>
          <span className="px-3 tabular-nums">Page {page} of {pages}</span>
          <Btn label="Next page" disabled={page === pages} onClick={() => setPage(p => p + 1)}><ChevronRight className="size-4" /></Btn>
        </div>
      </div>

      {/* Franchise detail */}
      <Sheet open={!!open} onOpenChange={o => !o && setOpenId(null)}>
        <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto bg-white text-slate-900">
          {open && (
            <>
              <SheetHeader className="border-b border-slate-200 pb-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{start} to {end}</p>
                <SheetTitle className="text-slate-900">{open.franchise}</SheetTitle>
                <SheetDescription className="text-slate-500">{open.franchiseId} · {open.district}, {open.region} ({open.zone})</SheetDescription>
              </SheetHeader>
              <div className="px-4 space-y-5 pb-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-200 rounded-md divide-x divide-slate-200">
                  {COLUMNS.map(c => (
                    <div key={c.key} className="px-3 py-2.5"><p className="text-[11px] uppercase tracking-wide text-slate-500">{c.label}</p><p className="font-semibold tabular-nums">{num(open[c.key])}</p></div>
                  ))}
                </div>
                <Btn onClick={() => download(productRows([open], start, end), `${open.franchiseId}-${fileRange}.csv`)} disabled={!open.products.length}><Download className="size-4" /> Download franchise report</Btn>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">Products sold ({open.products.length})</p>
                  <div className="border border-slate-200 rounded-md overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-slate-500 uppercase tracking-wide text-[10px]">
                        <tr>{['Product', 'Units', 'Sales (PKR)', 'Points allocated'].map((h, i) => <th key={h} className={`px-2.5 py-2 font-medium ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {open.products.map(p => (
                          <tr key={p.sku}>
                            <td className="px-2.5 py-1.5"><span className="block">{p.product}</span><span className="block text-slate-400">{p.sku}</span></td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums">{num(p.units)}</td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums">{num(p.salesValue)}</td>
                            <td className="px-2.5 py-1.5 text-right tabular-nums">{num(p.pointsAllocated)}</td>
                          </tr>
                        ))}
                        {!open.products.length && <tr><td colSpan={4} className="text-center py-6 text-slate-400">No products sold in this period</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
