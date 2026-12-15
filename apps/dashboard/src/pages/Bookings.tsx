import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  Plus,
  X,
  Pencil,
  CreditCard,
  Ban,
  LogIn,
  LogOut,
  CheckCircle2,
  UserX,
} from 'lucide-react';
import { bookingsApi, guestsApi, paymentsApi, roomsApi } from '../services/hmsApi';
import {
  BOOKING_STATUS_META,
  BOOKING_TRANSITIONS,
  BookingStatus,
  normalizeBookingStatus,
} from '../lib/enums';
import { useHotel } from '../context/HotelContext';
import { useToast } from '../components/ui/Toast';
import { BookingStatusBadge, PaymentMethodBadge } from '../components/ui/HmsBadges';
import Modal from '../components/ui/Modal';
import CreateBookingModal from '../components/hms/CreateBookingModal';
import RecordPaymentModal from '../components/hms/RecordPaymentModal';
import type { BookingDto } from '../types/hms';

export default function Bookings() {
  const { formatMoney } = useHotel();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [guestFilter, setGuestFilter] = useState<string>('');
  const [roomFilter, setRoomFilter] = useState<string>('');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingDto | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);

  // Edit booking state
  const [editGuestId, setEditGuestId] = useState<string>('');
  const [editRoomId, setEditRoomId] = useState<string>('');
  const [editCheckIn, setEditCheckIn] = useState<string>('');
  const [editCheckOut, setEditCheckOut] = useState<string>('');
  const [editGuestsCount, setEditGuestsCount] = useState<number>(1);

  const invalidDateFilter = Boolean(fromDate && toDate && toDate <= fromDate);

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['bookings', statusFilter, guestFilter, roomFilter, fromDate, toDate],
    queryFn: () =>
      bookingsApi.getAll({
        bookingStatus: statusFilter !== '' ? (Number(statusFilter) as BookingStatus) : undefined,
        guestId: guestFilter ? Number(guestFilter) : undefined,
        roomId: roomFilter ? Number(roomFilter) : undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      }),
    enabled: !invalidDateFilter,
  });

  const { data: guests = [] } = useQuery({
    queryKey: ['guests'],
    queryFn: () => guestsApi.getAll(),
  });

  const { data: rooms = [] } = useQuery({
    queryKey: ['rooms'],
    queryFn: () => roomsApi.getAll(),
  });

  // Handle query params (?action=new or ?bookingId=123)
  useEffect(() => {
    const action = searchParams.get('action');
    const targetId = searchParams.get('bookingId');
    if (action === 'new') {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      setSearchParams(next, { replace: true });
    }
    if (targetId) {
      const idNum = Number(targetId);
      const found = bookings.find((b) => b.bookingId === idNum);
      if (found) {
        setSelectedBooking(found);
      } else if (!Number.isNaN(idNum) && idNum > 0) {
        bookingsApi.getById(idNum).then(setSelectedBooking).catch(() => {});
      }
    }
  }, [searchParams, bookings, setSearchParams]);

  const { data: bookingPayments = [] } = useQuery({
    queryKey: ['payments', 'booking', selectedBooking?.bookingId],
    queryFn: () => paymentsApi.getByBooking(selectedBooking!.bookingId),
    enabled: !!selectedBooking,
  });

  const filteredBookings = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return bookings;
    return bookings.filter(
      (b) =>
        b.bookingNumber.toLowerCase().includes(term) ||
        b.guestName.toLowerCase().includes(term) ||
        b.roomNumber.toLowerCase().includes(term),
    );
  }, [bookings, searchTerm]);

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: BookingStatus }) =>
      bookingsApi.updateStatus(id, status),
    onSuccess: async (_res, { id }) => {
      toast('success', 'Booking status updated.');
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (selectedBooking?.bookingId === id) {
        const refreshed = await bookingsApi.getById(id);
        setSelectedBooking(refreshed);
      }
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => bookingsApi.cancel(id),
    onSuccess: async (_res, id) => {
      toast('success', 'Booking cancelled.');
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (selectedBooking?.bookingId === id) {
        const refreshed = await bookingsApi.getById(id);
        setSelectedBooking(refreshed);
      }
    },
  });

  const patchMutation = useMutation({
    mutationFn: () =>
      bookingsApi.patch(selectedBooking!.bookingId, {
        guestId: Number(editGuestId),
        roomId: Number(editRoomId),
        checkInDate: editCheckIn,
        checkOutDate: editCheckOut,
        numberOfGuests: editGuestsCount,
      }),
    onSuccess: (updated) => {
      toast('success', 'Booking updated successfully.');
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setSelectedBooking(updated);
      setEditOpen(false);
    },
  });

  function openEditModal(b: BookingDto) {
    setEditGuestId(String(b.guestId));
    setEditRoomId(String(b.roomId));
    setEditCheckIn(b.checkInDate.slice(0, 10));
    setEditCheckOut(b.checkOutDate.slice(0, 10));
    setEditGuestsCount(b.numberOfGuests);
    setEditOpen(true);
  }

  function closeDetailDrawer() {
    setSelectedBooking(null);
    if (searchParams.has('bookingId')) {
      const next = new URLSearchParams(searchParams);
      next.delete('bookingId');
      setSearchParams(next, { replace: true });
    }
  }

  function handlePatchSubmit(e: FormEvent) {
    e.preventDefault();
    patchMutation.mutate();
  }

  const transitionIcons: Partial<Record<BookingStatus, typeof CheckCircle2>> = {
    [BookingStatus.Confirmed]: CheckCircle2,
    [BookingStatus.CheckedIn]: LogIn,
    [BookingStatus.CheckedOut]: LogOut,
    [BookingStatus.NoShow]: UserX,
    [BookingStatus.Cancelled]: Ban,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-telivity-teal/10 text-telivity-teal">
            <CalendarDays size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-telivity-navy">Bookings</h1>
            <p className="text-xs text-telivity-mid-grey">
              {filteredBookings.length} booking{filteredBookings.length === 1 ? '' : 's'} shown
            </p>
          </div>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 bg-telivity-teal text-white rounded-xl px-4 py-2.5 text-sm font-semibold hover:bg-telivity-light-teal transition-colors"
        >
          <Plus size={16} /> New Booking
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">Search</label>
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Booking #, guest name, or room…"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          >
            <option value="">All Statuses</option>
            {(Object.entries(BOOKING_STATUS_META) as [string, { label: string }][]).map(
              ([val, meta]) => (
                <option key={val} value={val}>
                  {meta.label}
                </option>
              ),
            )}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">Guest</label>
          <select
            value={guestFilter}
            onChange={(e) => setGuestFilter(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          >
            <option value="">All Guests</option>
            {guests.map((g) => (
              <option key={g.guestId} value={g.guestId}>
                {g.fullName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">Room</label>
          <select
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          >
            <option value="">All Rooms</option>
            {rooms.map((r) => (
              <option key={r.roomId} value={r.roomId}>
                Room {r.roomNumber}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="block text-[11px] font-medium text-telivity-slate mb-1">From</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-2 py-2 text-xs focus:outline-none focus:border-telivity-teal"
            />
          </div>
          <div className="flex-1">
            <label className="block text-[11px] font-medium text-telivity-slate mb-1">To</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-2 py-2 text-xs focus:outline-none focus:border-telivity-teal"
            />
          </div>
        </div>
      </div>

      {invalidDateFilter && (
        <p className="text-xs text-telivity-orange font-medium">
          Filter “To” date must be strictly after “From” date.
        </p>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-telivity-teal/5 border-b border-gray-100 text-left text-xs font-semibold text-telivity-slate uppercase">
                <th className="px-4 py-3">Booking #</th>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Room</th>
                <th className="px-4 py-3">Stay</th>
                <th className="px-4 py-3">Guests</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Remaining</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((b, i) => (
                <tr
                  key={b.bookingId}
                  onClick={() => setSelectedBooking(b)}
                  className={`border-b border-gray-50 cursor-pointer hover:bg-telivity-light-grey/60 transition-colors ${
                    i % 2 === 1 ? 'bg-gray-50/40' : ''
                  }`}
                >
                  <td className="px-4 py-3 text-sm font-mono font-semibold text-telivity-navy">
                    {b.bookingNumber}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-telivity-navy">{b.guestName}</td>
                  <td className="px-4 py-3 text-sm text-telivity-slate">Room {b.roomNumber}</td>
                  <td className="px-4 py-3 text-xs text-telivity-slate">
                    {b.checkInDate.slice(0, 10)} → {b.checkOutDate.slice(0, 10)}
                  </td>
                  <td className="px-4 py-3 text-sm text-telivity-slate">{b.numberOfGuests}</td>
                  <td className="px-4 py-3">
                    <BookingStatusBadge status={b.bookingStatus} />
                  </td>
                  <td className="px-4 py-3 text-sm text-right font-medium text-telivity-navy">
                    {formatMoney(b.totalAmount)}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-telivity-dark-teal">
                    {formatMoney(b.paidAmount)}
                  </td>
                  <td className="px-4 py-3 text-sm text-right font-semibold">
                    {b.remainingAmount > 0 ? (
                      <span className="text-telivity-orange">{formatMoney(b.remainingAmount)}</span>
                    ) : (
                      <span className="text-telivity-dark-teal">Paid</span>
                    )}
                  </td>
                </tr>
              ))}
              {!isLoading && filteredBookings.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-telivity-mid-grey">
                    No bookings match your current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Booking Detail Slide-Over */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/35" onClick={closeDetailDrawer} />
          <div className="relative w-full max-w-lg bg-white shadow-2xl overflow-y-auto flex flex-col">
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10">
              <div>
                <p className="text-xs font-mono text-telivity-mid-grey">
                  #{selectedBooking.bookingId}
                </p>
                <h2 className="text-lg font-semibold text-telivity-navy">
                  {selectedBooking.bookingNumber}
                </h2>
              </div>
              <button
                onClick={closeDetailDrawer}
                className="p-1.5 rounded-lg hover:bg-telivity-light-grey"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              <div className="flex items-center justify-between">
                <BookingStatusBadge status={selectedBooking.bookingStatus} />
                {(normalizeBookingStatus(selectedBooking.bookingStatus) === BookingStatus.Pending ||
                  normalizeBookingStatus(selectedBooking.bookingStatus) ===
                    BookingStatus.Confirmed) && (
                  <button
                    onClick={() => openEditModal(selectedBooking)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-telivity-teal hover:underline"
                  >
                    <Pencil size={13} /> Edit Stay Details
                  </button>
                )}
              </div>

              {/* Stay Summary */}
              <div className="grid grid-cols-2 gap-4 bg-telivity-light-grey/60 rounded-xl p-4 text-sm">
                <div>
                  <p className="text-xs text-telivity-mid-grey">Guest</p>
                  <p className="font-semibold text-telivity-navy">{selectedBooking.guestName}</p>
                </div>
                <div>
                  <p className="text-xs text-telivity-mid-grey">Room</p>
                  <p className="font-semibold text-telivity-navy">
                    Room {selectedBooking.roomNumber}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-telivity-mid-grey">Check-In</p>
                  <p className="font-medium text-telivity-slate">
                    {selectedBooking.checkInDate.slice(0, 10)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-telivity-mid-grey">Check-Out</p>
                  <p className="font-medium text-telivity-slate">
                    {selectedBooking.checkOutDate.slice(0, 10)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-telivity-mid-grey">Party Size</p>
                  <p className="font-medium text-telivity-slate">
                    {selectedBooking.numberOfGuests} Guest
                    {selectedBooking.numberOfGuests > 1 ? 's' : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-telivity-mid-grey">Booked On</p>
                  <p className="font-medium text-telivity-slate">
                    {selectedBooking.createdAt.slice(0, 10)}
                  </p>
                </div>
              </div>

              {/* Financial Progress */}
              <div className="border border-gray-100 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-telivity-navy uppercase tracking-wider">
                    Folio Balance
                  </span>
                  {selectedBooking.remainingAmount > 0 &&
                    normalizeBookingStatus(selectedBooking.bookingStatus) !==
                      BookingStatus.Cancelled &&
                    normalizeBookingStatus(selectedBooking.bookingStatus) !==
                      BookingStatus.NoShow && (
                      <button
                        onClick={() => setPaymentModalOpen(true)}
                        className="inline-flex items-center gap-1 bg-telivity-teal text-white px-3 py-1 rounded-lg text-xs font-semibold hover:bg-telivity-light-teal"
                      >
                        <CreditCard size={12} /> Record Payment
                      </button>
                    )}
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-telivity-light-grey/50 rounded-lg p-2.5">
                    <p className="text-[11px] text-telivity-mid-grey">Total</p>
                    <p className="text-sm font-semibold text-telivity-navy">
                      {formatMoney(selectedBooking.totalAmount)}
                    </p>
                  </div>
                  <div className="bg-telivity-dark-teal/5 rounded-lg p-2.5">
                    <p className="text-[11px] text-telivity-mid-grey">Paid</p>
                    <p className="text-sm font-semibold text-telivity-dark-teal">
                      {formatMoney(selectedBooking.paidAmount)}
                    </p>
                  </div>
                  <div className="bg-telivity-orange/5 rounded-lg p-2.5">
                    <p className="text-[11px] text-telivity-mid-grey">Remaining</p>
                    <p className="text-sm font-semibold text-telivity-orange">
                      {formatMoney(selectedBooking.remainingAmount)}
                    </p>
                  </div>
                </div>

                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-telivity-dark-teal transition-all"
                    style={{
                      width: `${
                        selectedBooking.totalAmount > 0
                          ? Math.min(
                              100,
                              Math.round(
                                (selectedBooking.paidAmount / selectedBooking.totalAmount) * 100,
                              ),
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              {/* Status Transitions */}
              {(() => {
                const currentStatus = normalizeBookingStatus(selectedBooking.bookingStatus);
                const allowed = BOOKING_TRANSITIONS[currentStatus] ?? [];
                if (allowed.length === 0) return null;
                return (
                  <div>
                    <p className="text-xs font-semibold text-telivity-mid-grey uppercase tracking-wider mb-2">
                      Workflow Actions
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {allowed.map((nextSt) => {
                        const Icon = transitionIcons[nextSt] ?? CheckCircle2;
                        const label = BOOKING_STATUS_META[nextSt].label;
                        const isCancel = nextSt === BookingStatus.Cancelled;
                        return (
                          <button
                            key={nextSt}
                            onClick={() => {
                              if (isCancel) {
                                cancelMutation.mutate(selectedBooking.bookingId);
                              } else {
                                statusMutation.mutate({
                                  id: selectedBooking.bookingId,
                                  status: nextSt,
                                });
                              }
                            }}
                            disabled={statusMutation.isPending || cancelMutation.isPending}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                              isCancel
                                ? 'border border-red-200 text-red-600 hover:bg-red-50'
                                : 'bg-telivity-navy text-white hover:bg-telivity-slate'
                            }`}
                          >
                            <Icon size={13} />
                            {isCancel ? 'Cancel Booking' : `Mark ${label}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Payment History for this booking */}
              <div>
                <p className="text-xs font-semibold text-telivity-mid-grey uppercase tracking-wider mb-2">
                  Payment Transactions ({bookingPayments.length})
                </p>
                {bookingPayments.length === 0 ? (
                  <p className="text-xs text-telivity-mid-grey bg-telivity-light-grey/50 rounded-xl p-4 text-center">
                    No payments recorded for this booking yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {bookingPayments.map((p) => (
                      <div
                        key={p.paymentId}
                        className="border border-gray-100 rounded-xl p-3 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-telivity-navy">
                              {formatMoney(p.amount)}
                            </span>
                            <PaymentMethodBadge method={p.paymentMethod} />
                          </div>
                          {p.transactionReference && (
                            <p className="text-telivity-mid-grey mt-0.5 font-mono">
                              Ref: {p.transactionReference}
                            </p>
                          )}
                          {p.notes && <p className="text-telivity-slate mt-0.5">{p.notes}</p>}
                        </div>
                        <span className="text-telivity-mid-grey">
                          {p.paymentDate.slice(0, 10)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Booking Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`Edit ${selectedBooking?.bookingNumber ?? 'Booking'}`}
      >
        <form onSubmit={handlePatchSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">Guest *</label>
            <select
              required
              value={editGuestId}
              onChange={(e) => setEditGuestId(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            >
              {guests.map((g) => (
                <option key={g.guestId} value={g.guestId}>
                  {g.fullName} ({g.phone})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">Room *</label>
            <select
              required
              value={editRoomId}
              onChange={(e) => setEditRoomId(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            >
              {rooms.map((r) => (
                <option key={r.roomId} value={r.roomId}>
                  Room {r.roomNumber} ({r.roomTypeName} · {formatMoney(r.price)}/nt)
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">
                Check-In *
              </label>
              <input
                type="date"
                required
                value={editCheckIn}
                onChange={(e) => setEditCheckIn(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">
                Check-Out *
              </label>
              <input
                type="date"
                required
                value={editCheckOut}
                onChange={(e) => setEditCheckOut(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Number of Guests *
            </label>
            <input
              type="number"
              min={1}
              max={20}
              required
              value={editGuestsCount}
              onChange={(e) =>
                setEditGuestsCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
              }
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>
          <button
            type="submit"
            disabled={patchMutation.isPending}
            className="w-full bg-telivity-teal text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-telivity-light-teal disabled:opacity-50"
          >
            {patchMutation.isPending ? 'Saving Changes…' : 'Update Booking'}
          </button>
        </form>
      </Modal>

      <CreateBookingModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <RecordPaymentModal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        preselectedBooking={selectedBooking}
      />
    </div>
  );
}
