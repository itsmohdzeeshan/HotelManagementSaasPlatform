import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard } from 'lucide-react';
import Modal from '../ui/Modal';
import { bookingsApi, paymentsApi } from '../../services/hmsApi';
import {
  BookingStatus,
  PAYMENT_METHOD_META,
  PaymentMethod,
  normalizeBookingStatus,
} from '../../lib/enums';
import { useHotel } from '../../context/HotelContext';
import { useToast } from '../ui/Toast';
import type { BookingDto } from '../../types/hms';

interface RecordPaymentModalProps {
  open: boolean;
  onClose: () => void;
  preselectedBooking?: Pick<
    BookingDto,
    'bookingId' | 'bookingNumber' | 'guestName' | 'roomNumber' | 'totalAmount' | 'paidAmount' | 'remainingAmount' | 'bookingStatus'
  > | null;
}

export default function RecordPaymentModal({
  open,
  onClose,
  preselectedBooking = null,
}: RecordPaymentModalProps) {
  const { formatMoney } = useHotel();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [bookingId, setBookingId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.Card);
  const [transactionReference, setTransactionReference] = useState('');
  const [notes, setNotes] = useState('');

  const { data: bookings = [] } = useQuery({
    queryKey: ['bookings', 'payable'],
    queryFn: () => bookingsApi.getAll(),
    enabled: open && !preselectedBooking,
  });

  const payableBookings = useMemo(
    () =>
      bookings.filter((b) => {
        const st = normalizeBookingStatus(b.bookingStatus);
        return (
          st !== BookingStatus.Cancelled &&
          st !== BookingStatus.NoShow &&
          b.remainingAmount > 0
        );
      }),
    [bookings],
  );

  const activeBooking = useMemo(() => {
    if (preselectedBooking) return preselectedBooking;
    const id = Number(bookingId);
    return payableBookings.find((b) => b.bookingId === id) ?? null;
  }, [preselectedBooking, bookingId, payableBookings]);

  useEffect(() => {
    if (!open) return;
    if (preselectedBooking) {
      setBookingId(String(preselectedBooking.bookingId));
      setAmount(
        preselectedBooking.remainingAmount > 0
          ? String(preselectedBooking.remainingAmount)
          : '',
      );
    } else {
      setBookingId('');
      setAmount('');
    }
    setPaymentMethod(PaymentMethod.Card);
    setTransactionReference('');
    setNotes('');
  }, [open, preselectedBooking]);

  useEffect(() => {
    if (!preselectedBooking && activeBooking && !amount) {
      setAmount(String(activeBooking.remainingAmount));
    }
  }, [preselectedBooking, activeBooking, amount]);

  const createPayment = useMutation({
    mutationFn: () =>
      paymentsApi.create({
        bookingId: Number(bookingId),
        amount: Number(amount),
        paymentMethod,
        transactionReference: transactionReference.trim() || undefined,
        notes: notes.trim() || undefined,
      }),
    onSuccess: () => {
      toast('success', 'Payment recorded successfully.');
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onClose();
    },
  });

  const numericAmount = Number(amount);
  const maxRemaining = activeBooking?.remainingAmount ?? 0;
  const amountInvalid =
    !Number.isFinite(numericAmount) ||
    numericAmount <= 0 ||
    (activeBooking !== null && numericAmount > maxRemaining + 0.001);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!bookingId || amountInvalid) return;
    createPayment.mutate();
  }

  return (
    <Modal open={open} onClose={onClose} title="Record Payment">
      <form onSubmit={handleSubmit} className="space-y-4">
        {preselectedBooking ? (
          <div className="rounded-xl bg-telivity-teal/5 border border-telivity-teal/20 p-3.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-mono font-semibold text-telivity-navy">
                {preselectedBooking.bookingNumber}
              </span>
              <span className="text-xs text-telivity-slate">
                Room {preselectedBooking.roomNumber}
              </span>
            </div>
            <p className="text-xs text-telivity-slate mt-1">{preselectedBooking.guestName}</p>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-telivity-teal/15 text-xs">
              <span className="text-telivity-mid-grey">Remaining Balance</span>
              <span className="font-semibold text-telivity-orange">
                {formatMoney(preselectedBooking.remainingAmount)}
              </span>
            </div>
          </div>
        ) : (
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Booking *
            </label>
            <select
              required
              value={bookingId}
              onChange={(e) => {
                setBookingId(e.target.value);
                const found = payableBookings.find((b) => String(b.bookingId) === e.target.value);
                setAmount(found ? String(found.remainingAmount) : '');
              }}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            >
              <option value="">Select booking with balance due…</option>
              {payableBookings.map((b) => (
                <option key={b.bookingId} value={b.bookingId}>
                  {b.bookingNumber} · {b.guestName} (Rm {b.roomNumber}) — Due{' '}
                  {formatMoney(b.remainingAmount)}
                </option>
              ))}
            </select>
            {payableBookings.length === 0 && (
              <p className="text-xs text-telivity-mid-grey mt-1">
                All active bookings are fully settled.
              </p>
            )}
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-telivity-slate">Amount *</label>
            {activeBooking && activeBooking.remainingAmount > 0 && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAmount((activeBooking.remainingAmount / 2).toFixed(2))}
                  className="text-[11px] text-telivity-teal hover:underline font-medium"
                >
                  50% ({formatMoney(activeBooking.remainingAmount / 2)})
                </button>
                <button
                  type="button"
                  onClick={() => setAmount(String(activeBooking.remainingAmount))}
                  className="text-[11px] text-telivity-teal hover:underline font-semibold"
                >
                  Full ({formatMoney(activeBooking.remainingAmount)})
                </button>
              </div>
            )}
          </div>
          <input
            type="number"
            step="0.01"
            min="0.01"
            max={activeBooking ? activeBooking.remainingAmount : undefined}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          />
          {activeBooking && numericAmount > activeBooking.remainingAmount + 0.001 && (
            <p className="text-xs text-telivity-orange mt-1">
              Amount cannot exceed remaining balance ({formatMoney(activeBooking.remainingAmount)}).
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-telivity-slate mb-1.5">
            Payment Method *
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(Object.entries(PAYMENT_METHOD_META) as [string, { label: string }][]).map(
              ([val, meta]) => {
                const methodNum = Number(val) as PaymentMethod;
                const active = paymentMethod === methodNum;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setPaymentMethod(methodNum)}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                      active
                        ? 'border-telivity-teal bg-telivity-teal/10 text-telivity-teal'
                        : 'border-gray-200 text-telivity-slate hover:border-gray-300'
                    }`}
                  >
                    {meta.label}
                  </button>
                );
              },
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-telivity-slate mb-1">
            Transaction Reference
          </label>
          <input
            type="text"
            maxLength={100}
            value={transactionReference}
            onChange={(e) => setTransactionReference(e.target.value)}
            placeholder="UPI ref / Auth code / Receipt #"
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-telivity-slate mb-1">Notes</label>
          <textarea
            rows={2}
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional payment note…"
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          />
        </div>

        <button
          type="submit"
          disabled={!bookingId || amountInvalid || createPayment.isPending}
          className="w-full flex items-center justify-center gap-2 bg-telivity-teal text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-telivity-light-teal disabled:opacity-50 transition-colors"
        >
          <CreditCard size={15} />
          {createPayment.isPending ? 'Recording Payment…' : 'Record Payment'}
        </button>
      </form>
    </Modal>
  );
}
