import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  CreditCard,
  Plus,
  Wallet,
  Receipt,
  Clock,
  Printer,
} from 'lucide-react';
import { bookingsApi, paymentsApi } from '../services/hmsApi';
import {
  PAYMENT_METHOD_META,
  PaymentMethod,
  normalizePaymentMethod,
} from '../lib/enums';
import { useHotel } from '../context/HotelContext';
import KpiCard from '../components/ui/KpiCard';
import { PaymentMethodBadge } from '../components/ui/HmsBadges';
import Modal from '../components/ui/Modal';
import RecordPaymentModal from '../components/hms/RecordPaymentModal';
import type { PaymentDto } from '../types/hms';

export default function Payments() {
  const { hotel, formatMoney } = useHotel();
  const [searchParams, setSearchParams] = useSearchParams();

  const [bookingFilter, setBookingFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [recordOpen, setRecordOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentDto | null>(null);

  const invalidDates = Boolean(fromDate && toDate && toDate < fromDate);

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ['payments', bookingFilter, methodFilter, fromDate, toDate],
    queryFn: () =>
      paymentsApi.getAll({
        bookingId: bookingFilter ? Number(bookingFilter) : undefined,
        paymentMethod: methodFilter !== '' ? (Number(methodFilter) as PaymentMethod) : undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      }),
    enabled: !invalidDates,
  });

  const { data: summary } = useQuery({
    queryKey: ['payments', 'summary', fromDate, toDate],
    queryFn: () =>
      paymentsApi.getSummary({
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      }),
    enabled: !invalidDates,
  });

  const { data: bookings = [] } = useQuery({
    queryKey: ['bookings'],
    queryFn: () => bookingsApi.getAll(),
  });

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setRecordOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-telivity-teal/10 text-telivity-teal">
            <CreditCard size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-telivity-navy">Payments & Billing</h1>
            <p className="text-xs text-telivity-mid-grey">
              Real-time folio settlements, payment method breakdown, and transaction ledger
            </p>
          </div>
        </div>

        <button
          onClick={() => setRecordOpen(true)}
          className="inline-flex items-center gap-2 bg-telivity-teal text-white rounded-xl px-4 py-2.5 text-sm font-semibold hover:bg-telivity-light-teal transition-colors"
        >
          <Plus size={16} /> Record Payment
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard
          title="Total Collected"
          value={summary ? formatMoney(summary.totalCollected) : '—'}
          subtitle="Within selected date range"
          icon={Wallet}
        />
        <KpiCard
          title="Transactions"
          value={summary?.totalPayments ?? 0}
          subtitle="Completed payment entries"
          icon={Receipt}
        />
        <KpiCard
          title="Total Outstanding"
          value={summary ? formatMoney(summary.outstandingAmount) : '—'}
          subtitle="Across active non-cancelled bookings"
          icon={Clock}
          numericValue={summary && summary.outstandingAmount > 0 ? 10 : 100}
          threshold={{ warnBelow: 50 }}
        />
      </div>

      {/* Method Breakdown Chips */}
      {summary && summary.methodBreakdown.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-telivity-mid-grey mb-3">
            Collection by Payment Method
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {summary.methodBreakdown.map((m) => {
              const method = normalizePaymentMethod(m.paymentMethod);
              return (
                <div
                  key={method}
                  className="border border-gray-100 rounded-xl p-3 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between">
                    <PaymentMethodBadge method={method} />
                    <span className="text-xs text-telivity-mid-grey">{m.paymentCount}×</span>
                  </div>
                  <p className="text-base font-bold text-telivity-navy mt-1">
                    {formatMoney(m.totalAmount)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">Booking</label>
          <select
            value={bookingFilter}
            onChange={(e) => setBookingFilter(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          >
            <option value="">All Bookings</option>
            {bookings.map((b) => (
              <option key={b.bookingId} value={b.bookingId}>
                {b.bookingNumber} · {b.guestName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">Method</label>
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          >
            <option value="">All Methods</option>
            {(Object.entries(PAYMENT_METHOD_META) as [string, { label: string }][]).map(
              ([val, meta]) => (
                <option key={val} value={val}>
                  {meta.label}
                </option>
              ),
            )}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">From</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">To</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          />
        </div>
      </div>

      {invalidDates && (
        <p className="text-xs text-telivity-orange font-medium">
          “To” date cannot be earlier than “From” date.
        </p>
      )}

      {/* Payments Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-telivity-teal/5 border-b border-gray-100 text-left text-xs font-semibold text-telivity-slate uppercase">
                <th className="px-4 py-3">Payment #</th>
                <th className="px-4 py-3">Booking #</th>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Room</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p, i) => (
                <tr
                  key={p.paymentId}
                  onClick={() => setSelectedPayment(p)}
                  className={`border-b border-gray-50 cursor-pointer hover:bg-telivity-light-grey/60 ${
                    i % 2 === 1 ? 'bg-gray-50/40' : ''
                  }`}
                >
                  <td className="px-4 py-3 text-xs font-mono text-telivity-mid-grey">
                    #{p.paymentId}
                  </td>
                  <td className="px-4 py-3 text-sm font-mono font-semibold text-telivity-navy">
                    {p.bookingNumber}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-telivity-navy">
                    {p.guestName}
                  </td>
                  <td className="px-4 py-3 text-sm text-telivity-slate">Room {p.roomNumber}</td>
                  <td className="px-4 py-3">
                    <PaymentMethodBadge method={p.paymentMethod} />
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-telivity-slate">
                    {p.transactionReference || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-telivity-mid-grey">
                    {p.paymentDate.slice(0, 10)}
                  </td>
                  <td className="px-4 py-3 text-sm text-right font-bold text-telivity-dark-teal">
                    {formatMoney(p.amount)}
                  </td>
                </tr>
              ))}
              {!isLoading && payments.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-telivity-mid-grey">
                    No payment records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Receipt Detail Modal */}
      <Modal
        open={!!selectedPayment}
        onClose={() => setSelectedPayment(null)}
        title={`Payment Receipt #${selectedPayment?.paymentId ?? ''}`}
      >
        {selectedPayment && (
          <div className="space-y-4 text-sm">
            <div className="text-center border-b border-dashed border-gray-200 pb-4">
              <p className="text-xs uppercase tracking-wider text-telivity-mid-grey">
                {hotel?.name}
              </p>
              <p className="text-2xl font-bold text-telivity-dark-teal mt-1">
                {formatMoney(selectedPayment.amount)}
              </p>
              <div className="mt-2">
                <PaymentMethodBadge method={selectedPayment.paymentMethod} />
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-telivity-mid-grey">Booking Number</span>
                <span className="font-mono font-semibold text-telivity-navy">
                  {selectedPayment.bookingNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-telivity-mid-grey">Guest Name</span>
                <span className="font-semibold text-telivity-navy">
                  {selectedPayment.guestName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-telivity-mid-grey">Room Number</span>
                <span className="font-semibold text-telivity-navy">
                  Room {selectedPayment.roomNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-telivity-mid-grey">Payment Date</span>
                <span className="text-telivity-slate">
                  {selectedPayment.paymentDate.slice(0, 10)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-telivity-mid-grey">Reference</span>
                <span className="font-mono text-telivity-slate">
                  {selectedPayment.transactionReference || '—'}
                </span>
              </div>
              {selectedPayment.notes && (
                <div className="pt-2 border-t border-gray-100">
                  <span className="text-telivity-mid-grey block mb-1">Notes</span>
                  <p className="bg-telivity-light-grey/60 rounded-lg p-2.5 text-telivity-slate">
                    {selectedPayment.notes}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full inline-flex items-center justify-center gap-2 border border-gray-200 rounded-xl py-2 text-xs font-semibold text-telivity-navy hover:border-telivity-teal print:hidden"
            >
              <Printer size={14} /> Print Receipt
            </button>
          </div>
        )}
      </Modal>

      <RecordPaymentModal open={recordOpen} onClose={() => setRecordOpen(false)} />
    </div>
  );
}
