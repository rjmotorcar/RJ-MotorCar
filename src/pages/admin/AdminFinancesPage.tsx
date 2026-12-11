import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Download, Plus, Printer, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { fetchBookings } from '@/services/bookingService';
import { fetchVehicles } from '@/services/catalogService';
import {
  deleteExpense,
  fetchFinancialLedger,
  recordFinancialTransaction,
  saveExpense,
} from '@/services/financeService';
import { formatPeso, pesosToCentavos } from '@/lib/currency';
import { downloadCsv } from '@/lib/csv';
import { formatManilaDate, formatManilaDateTime, todayManilaISO } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import type {
  Booking,
  Expense,
  ExpenseCategory,
  FinancialTransaction,
  PaymentMethod,
  TransactionType,
  Vehicle,
} from '@/types';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'fuel',
  'maintenance',
  'driver_allowance',
  'boat_fee',
  'marketing',
  'permits',
  'other',
];

export default function AdminFinancesPage() {
  const { user, role } = useAuth();
  const [tab, setTab] = useState<'ledger' | 'expenses'>('ledger');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  // Payment Modal
  const [txModal, setTxModal] = useState(false);
  const [txBookingId, setTxBookingId] = useState('');
  const [txType, setTxType] = useState<TransactionType>('payment');
  const [txMethod, setTxMethod] = useState<PaymentMethod>('cash');
  const [txAmountPesos, setTxAmountPesos] = useState('');
  const [txRef, setTxRef] = useState('');

  // Expense Form
  const [expModal, setExpModal] = useState(false);
  const [expCat, setExpCat] = useState<ExpenseCategory>('fuel');
  const [expDesc, setExpDesc] = useState('');
  const [expAmountPesos, setExpAmountPesos] = useState('');
  const [expVehicleId, setExpVehicleId] = useState('');
  const [expDate, setExpDate] = useState(() => todayManilaISO());

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadAll() {
    setLoading(true);
    const [bRes, ledger, vList] = await Promise.all([
      fetchBookings(),
      fetchFinancialLedger(),
      fetchVehicles(true),
    ]);
    setBookings(bRes.bookings);
    setTransactions(ledger.transactions);
    setExpenses(ledger.expenses);
    setVehicles(vList);
    if (!txBookingId && bRes.bookings[0]) setTxBookingId(bRes.bookings[0].id);
    setLoading(false);
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bookingMap = useMemo(
    () => new Map(bookings.map((b) => [b.id, b])),
    [bookings]
  );

  const summary = useMemo(() => {
    const activeBookings = bookings.filter((b) => !['cancelled', 'no_show'].includes(b.status));
    const bookedRevenue = activeBookings.reduce((s, b) => s + b.total_centavos, 0);

    const collectedPayments = transactions
      .filter((t) => t.tx_type === 'payment')
      .reduce((s, t) => s + t.amount_centavos, 0);
    const depositsHeld = transactions
      .filter((t) => t.tx_type === 'deposit')
      .reduce((s, t) => s + t.amount_centavos, 0);
    const refunds = transactions
      .filter((t) => t.tx_type === 'refund')
      .reduce((s, t) => s + t.amount_centavos, 0);

    const netCollected = collectedPayments - refunds;
    const totalExpenses = expenses.reduce((s, e) => s + e.amount_centavos, 0);
    const netProfit = netCollected - totalExpenses;
    const pendingReceivables = Math.max(0, bookedRevenue - (netCollected + depositsHeld));

    const vehicleRev = activeBookings
      .filter((b) => b.service_type === 'vehicle')
      .reduce((s, b) => s + b.total_centavos, 0);
    const tourRev = activeBookings
      .filter((b) => b.service_type === 'tour')
      .reduce((s, b) => s + b.total_centavos, 0);

    const onlineRev = activeBookings
      .filter((b) => b.booking_source === 'online')
      .reduce((s, b) => s + b.total_centavos, 0);
    const offlineRev = bookedRevenue - onlineRev;

    return {
      bookedRevenue,
      netCollected,
      depositsHeld,
      pendingReceivables,
      totalExpenses,
      netProfit,
      vehicleRev,
      tourRev,
      onlineRev,
      offlineRev,
    };
  }, [bookings, transactions, expenses]);

  async function handleSaveTx(e: FormEvent) {
    e.preventDefault();
    if (!txBookingId) return;
    setBusy(true);
    setError(null);
    try {
      await recordFinancialTransaction({
        bookingId: txBookingId,
        txType,
        paymentMethod: txMethod,
        amountCentavos: pesosToCentavos(txAmountPesos),
        referenceNo: txRef.trim(),
      });
      setTxModal(false);
      setTxAmountPesos('');
      setTxRef('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record transaction.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveExpense(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await saveExpense({
        category: expCat,
        description: expDesc.trim(),
        amountCentavos: pesosToCentavos(expAmountPesos),
        vehicleId: expVehicleId || null,
        expenseDate: expDate,
        recordedBy: user?.id ?? null,
      });
      setExpModal(false);
      setExpDesc('');
      setExpAmountPesos('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save expense.');
    } finally {
      setBusy(false);
    }
  }

  function handleExportCsv() {
    if (tab === 'ledger') {
      downloadCsv(
        `rj-motorbike-car-rental-payments-${todayManilaISO()}.csv`,
        ['Date', 'Booking Code', 'Customer', 'Type', 'Method', 'Amount (PHP)', 'Reference'],
        transactions.map((t) => {
          const bk = bookingMap.get(t.booking_id);
          return [
            formatManilaDateTime(t.recorded_at),
            bk?.booking_code || t.booking_id,
            bk?.customer_name || '',
            t.tx_type,
            t.payment_method,
            (t.amount_centavos / 100).toFixed(2),
            t.reference_no || '',
          ];
        })
      );
      return;
    }

    downloadCsv(
      `rj-motorbike-car-rental-expenses-${todayManilaISO()}.csv`,
      ['Date', 'Category', 'Description', 'Amount (PHP)'],
      expenses.map((ex) => [
        ex.expense_date,
        ex.category,
        ex.description,
        (ex.amount_centavos / 100).toFixed(2),
      ])
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            Financial Command Center
          </h1>
          <p className="text-sm text-muted">
            Booking revenue, collected payments, operating expenses, and net profit.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-4 text-xs font-semibold text-primary hover:bg-surface-high"
          >
            <Download size={14} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-4 text-xs font-semibold text-primary hover:bg-surface-high"
          >
            <Printer size={14} aria-hidden="true" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setTxModal(true);
            }}
            className="floating-control inline-flex h-10 items-center gap-1.5 rounded-full bg-secondary px-4 text-xs font-semibold text-white"
          >
            <Plus size={14} aria-hidden="true" />
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="floating-card p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Booked Gross</p>
          <p className="mt-1.5 text-xl font-extrabold text-primary tabular-nums-ui">
            {loading ? '—' : formatPeso(summary.bookedRevenue)}
          </p>
        </div>
        <div className="floating-card p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Net Collected</p>
          <p className="mt-1.5 text-xl font-extrabold text-secondary tabular-nums-ui">
            {loading ? '—' : formatPeso(summary.netCollected)}
          </p>
        </div>
        <div className="floating-card p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Receivables</p>
          <p className="mt-1.5 text-xl font-extrabold text-tertiary tabular-nums-ui">
            {loading ? '—' : formatPeso(summary.pendingReceivables)}
          </p>
        </div>
        <div className="floating-card p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Expenses</p>
          <p className="mt-1.5 text-xl font-extrabold text-red-700 tabular-nums-ui">
            {loading ? '—' : formatPeso(summary.totalExpenses)}
          </p>
        </div>
        <div className="floating-card p-4 border-secondary/40 bg-secondary-container/30">
          <p className="text-[11px] font-bold uppercase tracking-wider text-on-secondary-container">
            Net Profit
          </p>
          <p className="mt-1.5 text-xl font-extrabold text-primary tabular-nums-ui">
            {loading ? '—' : formatPeso(summary.netProfit)}
          </p>
        </div>
      </div>

      {/* Revenue Breakdown */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="floating-card p-5 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">By Service Line</p>
          <div className="flex justify-between text-sm">
            <span>Vehicle Rentals</span>
            <strong className="tabular-nums-ui">{formatPeso(summary.vehicleRev)}</strong>
          </div>
          <div className="flex justify-between text-sm">
            <span>Tour Packages</span>
            <strong className="tabular-nums-ui">{formatPeso(summary.tourRev)}</strong>
          </div>
        </div>
        <div className="floating-card p-5 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">By Booking Channel</p>
          <div className="flex justify-between text-sm">
            <span>Online (Google Sign-In)</span>
            <strong className="tabular-nums-ui">{formatPeso(summary.onlineRev)}</strong>
          </div>
          <div className="flex justify-between text-sm">
            <span>Walk-In / Call / Email / WhatsApp</span>
            <strong className="tabular-nums-ui">{formatPeso(summary.offlineRev)}</strong>
          </div>
        </div>
      </div>

      {/* Ledger / Expenses Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('ledger')}
            className={cn(
              'h-10 rounded-full px-4 text-xs font-bold',
              tab === 'ledger'
                ? 'bg-primary text-white'
                : 'border border-outline-variant bg-surface-low text-primary'
            )}
          >
            Payment Ledger ({transactions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('expenses')}
            className={cn(
              'h-10 rounded-full px-4 text-xs font-bold',
              tab === 'expenses'
                ? 'bg-primary text-white'
                : 'border border-outline-variant bg-surface-low text-primary'
            )}
          >
            Expenses ({expenses.length})
          </button>
        </div>

        {tab === 'expenses' && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setExpModal(true);
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-white"
          >
            <Plus size={14} aria-hidden="true" />
            <span>Add Expense</span>
          </button>
        )}
      </div>

      {tab === 'ledger' ? (
        <div className="floating-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-high font-bold text-muted">
                  <th className="p-3">Date</th>
                  <th className="p-3">Booking</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Method</th>
                  <th className="p-3">Reference</th>
                  <th className="p-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-muted">
                      No financial transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  transactions.map((t) => {
                    const bk = bookingMap.get(t.booking_id);
                    return (
                      <tr key={t.id}>
                        <td className="p-3 tabular-nums-ui text-muted">
                          {formatManilaDateTime(t.recorded_at)}
                        </td>
                        <td className="p-3 font-bold text-primary">
                          {bk ? `${bk.booking_code} · ${bk.customer_name}` : t.booking_id}
                        </td>
                        <td className="p-3">
                          <Badge tone={t.tx_type === 'refund' ? 'danger' : 'secondary'}>
                            {t.tx_type}
                          </Badge>
                        </td>
                        <td className="p-3 uppercase">{t.payment_method.replace('_', ' ')}</td>
                        <td className="p-3 text-muted">{t.reference_no || '—'}</td>
                        <td className="p-3 text-right font-extrabold tabular-nums-ui text-primary">
                          {t.tx_type === 'refund' ? '-' : ''}
                          {formatPeso(t.amount_centavos)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="floating-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-high font-bold text-muted">
                  <th className="p-3">Date</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Description</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-muted">
                      No operating expenses logged yet.
                    </td>
                  </tr>
                ) : (
                  expenses.map((ex) => (
                    <tr key={ex.id}>
                      <td className="p-3 tabular-nums-ui text-muted">
                        {formatManilaDate(ex.expense_date)}
                      </td>
                      <td className="p-3">
                        <Badge tone="neutral">{ex.category.replace('_', ' ')}</Badge>
                      </td>
                      <td className="p-3 font-medium text-primary">{ex.description}</td>
                      <td className="p-3 text-right font-bold text-red-700 tabular-nums-ui">
                        {formatPeso(ex.amount_centavos)}
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteExpense(ex.id);
                            await loadAll();
                          }}
                          aria-label={`Delete ${ex.description}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-700"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      <Modal open={txModal} onClose={() => setTxModal(false)} title="Record Payment" maxWidthClass="max-w-md">
        <form onSubmit={handleSaveTx} className="space-y-4 text-sm">
          <div>
            <label htmlFor="fin-bk" className="block text-xs font-bold text-muted mb-1">
              Booking *
            </label>
            <select
              id="fin-bk"
              value={txBookingId}
              onChange={(e) => setTxBookingId(e.target.value)}
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs"
            >
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.booking_code} — {b.customer_name} ({formatPeso(b.total_centavos)})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={txType}
              onChange={(e) => setTxType(e.target.value as TransactionType)}
              className="h-10 rounded-xl border border-outline-variant bg-surface px-3 text-xs"
            >
              <option value="payment">Payment</option>
              <option value="deposit">Deposit</option>
              {role && ['admin', 'owner', 'superadmin'].includes(role) && (
                <option value="refund">Refund</option>
              )}
            </select>
            <select
              value={txMethod}
              onChange={(e) => setTxMethod(e.target.value as PaymentMethod)}
              className="h-10 rounded-xl border border-outline-variant bg-surface px-3 text-xs"
            >
              <option value="cash">Cash</option>
              <option value="gcash">GCash</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="card">Card</option>
            </select>
          </div>
          <input
            type="number"
            required
            min={1}
            step="0.01"
            placeholder="Amount ₱ *"
            value={txAmountPesos}
            onChange={(e) => setTxAmountPesos(e.target.value)}
            className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
          />
          <input
            type="text"
            placeholder="Reference number"
            value={txRef}
            onChange={(e) => setTxRef(e.target.value)}
            className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
          />
          {error && <p className="rounded-xl bg-red-50 p-2 text-xs text-red-800">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="floating-control h-11 w-full rounded-full bg-secondary text-sm font-semibold text-white"
          >
            {busy ? 'Recording…' : 'Save Transaction'}
          </button>
        </form>
      </Modal>

      {/* Add Expense Modal */}
      <Modal open={expModal} onClose={() => setExpModal(false)} title="Log Operating Expense" maxWidthClass="max-w-md">
        <form onSubmit={handleSaveExpense} className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <select
              value={expCat}
              onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}
              className="h-10 rounded-xl border border-outline-variant bg-surface px-3 text-xs"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.replace('_', ' ')}
                </option>
              ))}
            </select>
            <input
              type="date"
              required
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              className="h-10 rounded-xl border border-outline-variant bg-surface px-3 text-xs"
            />
          </div>
          <input
            type="text"
            required
            placeholder="Description (e.g. Diesel refill) *"
            value={expDesc}
            onChange={(e) => setExpDesc(e.target.value)}
            className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              required
              min={1}
              step="0.01"
              placeholder="Amount ₱ *"
              value={expAmountPesos}
              onChange={(e) => setExpAmountPesos(e.target.value)}
              className="h-10 rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
            />
            <select
              value={expVehicleId}
              onChange={(e) => setExpVehicleId(e.target.value)}
              className="h-10 rounded-xl border border-outline-variant bg-surface px-3 text-xs"
            >
              <option value="">General / All</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
          {error && <p className="rounded-xl bg-red-50 p-2 text-xs text-red-800">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="floating-control h-11 w-full rounded-full bg-primary text-sm font-semibold text-white"
          >
            {busy ? 'Saving…' : 'Save Expense'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
