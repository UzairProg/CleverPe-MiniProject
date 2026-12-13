import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import Button from '../components/common/Button';
import DataTable from '../components/common/DataTable';
import Pagination from '../components/common/Pagination';
import SearchBar from '../components/common/SearchBar';
import { downloadSettlementExcel, downloadSettlementPDF, getSettlements } from '../services/reportService';
import './Reports.css';

const PAGE_SIZE = 10;
const RANGES = [['today', 'Today'], ['week', 'This Week'], ['month', 'This Month'], ['custom', 'Custom Date Range']];

// name, gross, refunds, commission, gst, gateway fee, status
const DEMO = [
  ['FreshMart', 450000, 25000, 42500, 7650, 6800, 'Completed'],
  ['TechZone', 520000, 20000, 60000, 10800, 9000, 'Completed'],
  ['StyleHub', 340000, 20000, 32000, 5760, 4800, 'Pending'],
  ['UrbanBites', 280000, 10000, 40500, 7290, 4590, 'Completed'],
  ['MedPlus Care', 220000, 10000, 16800, 3024, 2940, 'Pending'],
  ['FitGear', 190000, 15000, 21000, 3780, 2800, 'Completed'],
].map(([merchantName, gross, refunds, commission, gst, gatewayFee, status]) => ({
  merchantName, gross, refunds, commission, gst, gatewayFee, status,
  netSales: gross - refunds,
  netPayable: gross - refunds - commission - gst - gatewayFee,
}));

const COLUMNS = [
  ['gross', 'Gross Sales'], ['refunds', 'Cancellations & Refunds'], ['netSales', 'Net Sales'],
  ['commission', 'Commission'], ['gst', 'GST'], ['gatewayFee', 'Gateway Fee'], ['netPayable', 'Net Payable'],
];

const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function Reports() {
  const [range, setRange] = useState('month');
  const [draft, setDraft] = useState({ from: '', to: '' });
  const [dates, setDates] = useState({});
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [demo, setDemo] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [downloaded, setDownloaded] = useState(null);
  const [page, setPage] = useState(1);
  const waiting = range === 'custom' && !dates.from;

  useEffect(() => {
    if (waiting) return undefined;
    let stale = false;
    setLoading(true);
    setError('');
    getSettlements({ range, ...dates })
      .then((response) => {
        const list = response?.data?.settlements ?? response?.data ?? response;
        if (!Array.isArray(list)) throw new Error('Invalid response');
        if (!stale) { setRows(list); setDemo(false); }
      })
      .catch(() => {
        if (stale) return;
        setRows(import.meta.env.DEV ? DEMO : []);
        setDemo(import.meta.env.DEV);
        if (!import.meta.env.DEV) setError('Could not load the report. Refresh to try again.');
      })
      .finally(() => { if (!stale) setLoading(false); });
    return () => { stale = true; };
  }, [range, dates, waiting]);

  const shown = rows.filter((r) => r.merchantName.toLowerCase().includes(search.trim().toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = shown.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const total = Object.fromEntries(COLUMNS.map(([key]) => [key, shown.reduce((sum, r) => sum + Number(r[key] || 0), 0)]));
  const share = (n) => (total.gross ? (n / total.gross) * 100 : 0);
  const slices = [
    ['Net Payable', total.netPayable, '#6d35c9'],
    ['Commission', total.commission, '#b57edc'],
    ['Refunds', total.refunds, '#f59e0b'],
    ['GST & Gateway', total.gst + total.gatewayFee, '#34d399'],
  ];
  let end = 0;
  const donut = slices.map(([, value, color]) => `${color} ${end}% ${(end += share(value))}%`).join(', ');
  const highest = Math.max(1, ...shown.map((r) => r.netPayable));

  useEffect(() => { setPage(1); }, [search, range, dates]);

  const selectRange = (value) => {
    setRange(value);
    setDates({});
    if (value === 'custom') { setRows([]); setLoading(false); }
  };

  const exportFile = (download, label, extension) =>
    download(range, dates)
      .then(() => setDownloaded({ label, file: `settlement-report-${range}.${extension}` }))
      .catch(() => setError('Export failed. Try again once the report API is available.'));

  return (
    <div className="reports">
      <header className="reports-bar">
        <div><h1>Report &amp; Analytics</h1><p>View and manage merchant settlement information.</p></div>
        <div className="reports-bar">
          <Button className="reports-export" disabled={waiting} onClick={() => exportFile(downloadSettlementPDF, 'PDF', 'pdf')}>Export PDF</Button>
          <Button className="reports-export" disabled={waiting} onClick={() => exportFile(downloadSettlementExcel, 'Excel', 'xlsx')}>Export Excel</Button>
        </div>
      </header>

      <div className="reports-bar">
        <SearchBar className="reports-search" placeholder="Search by merchant name..." value={search} onChange={setSearch} />
        <div className="reports-ranges">
          {RANGES.map(([value, label]) => (
            <button key={value} type="button" className={range === value ? 'active' : ''} onClick={() => selectRange(value)}>{label}</button>
          ))}
        </div>
      </div>

      {range === 'custom' && (
        <form className="reports-bar reports-card" onSubmit={(e) => { e.preventDefault(); setDates(draft); }}>
          <label>From <input type="date" required value={draft.from} max={draft.to} onChange={(e) => setDraft({ ...draft, from: e.target.value })} /></label>
          <label>To <input type="date" required value={draft.to} min={draft.from} onChange={(e) => setDraft({ ...draft, to: e.target.value })} /></label>
          <button type="submit" className="active">Apply Range</button>
        </form>
      )}
      {demo && <p className="reports-notice">Showing sample figures (they do not change with the date range).</p>}
      {error && <p role="alert" className="reports-error">{error}</p>}

      <div className="reports-stats">
        {[['Total Gross Sales', total.gross], ['Total Commission', total.commission], ['Total Gateway Fee', total.gatewayFee], ['Total Net Payable', total.netPayable]].map(([label, value]) => (
          <div className="reports-card" key={label}><span>{label}</span><strong>{money(value)}</strong></div>
        ))}
      </div>

      <div className="reports-charts">
        <section className="reports-card">
          <h2>Net Payable by Merchant</h2>
          <div className="reports-chart">
            {shown.map((r) => (
              <div key={r.merchantName}>
                <small>{money(r.netPayable)}</small>
                <i style={{ height: `${Math.max(0, r.netPayable / highest) * 110}px` }} />
                <small>{r.merchantName}</small>
              </div>
            ))}
          </div>
        </section>
        <section className="reports-card">
          <h2>Settlement Breakdown</h2>
          <div className="reports-bar">
            <div className="reports-donut" style={{ background: total.gross ? `conic-gradient(${donut})` : '#eee' }} />
            <ul>
              {slices.map(([label, value, color]) => (
                <li key={label}><b style={{ color }}>●</b> {label} {share(value).toFixed(1)}%</li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <DataTable
        wrapperClassName="reports-card reports-table-wrap"
        tableClassName="reports-table"
        loading={loading}
        loadingMessage="Loading report..."
        emptyMessage={waiting ? 'Choose both dates, then apply the range.' : 'No settlements found.'}
        columns={['Merchant Name', ...COLUMNS.map(([, label]) => label), 'Settlement Status', 'Actions'].map((header) => ({ header }))}
        rows={shown.length ? [...pageRows, { merchantName: 'Total', ...total, isTotal: true }] : []}
        rowKey={(r) => r.merchantName}
        renderRow={(r) => (
          <>
            <td><strong>{r.merchantName}</strong></td>
            {COLUMNS.map(([key]) => <td key={key}>{money(r[key])}</td>)}
            <td>{!r.isTotal && <span className={`reports-status ${r.status.toLowerCase()}`}>{r.status}</span>}</td>
            <td>{!r.isTotal && <button type="button" onClick={() => setSelected(r)}>View Details</button>}</td>
          </>
        )}
      />

      {shown.length > 0 && (
        <Pagination
          className="reports-pagination"
          buttonsClassName=""
          currentPageClassName=""
          page={currentPage}
          totalPages={totalPages}
          onPageChange={setPage}
          summary={`Showing ${(currentPage - 1) * PAGE_SIZE + 1}-${Math.min(currentPage * PAGE_SIZE, shown.length)} of ${shown.length} merchants`}
        />
      )}

      {downloaded && (
        <div className="reports-overlay" onClick={() => setDownloaded(null)}>
          <section className="reports-card reports-dialog reports-success" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <span className="reports-success-icon"><Check size={20} /></span>
            <h2>{downloaded.label} File Downloaded Successfully!</h2>
            <p>Your settlement report <strong>{downloaded.file}</strong> has been downloaded to your device.</p>
            <button type="button" className="reports-back" onClick={() => setDownloaded(null)}>Back to Reports</button>
          </section>
        </div>
      )}

      {selected && (
        <div className="reports-overlay" onClick={() => setSelected(null)}>
          <section className="reports-card reports-dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>{selected.merchantName}</h2>
            {COLUMNS.map(([key, label]) => <p key={key}>{label}: <strong>{money(selected[key])}</strong></p>)}
            <button type="button" onClick={() => setSelected(null)}>Close</button>
          </section>
        </div>
      )}
    </div>
  );
}
