import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, format } from 'date-fns';
import {
  ConciergeBell,
  Search,
  LogIn,
  LogOut,
  CheckCircle2,
  XCircle,
  UserX,
  CreditCard,
  Sparkles,
  Plus,
} from 'lucide-react';
import {
  bookingsApi,
  cleaningTasksApi,
  roomsApi,
  roomTypesApi,
} from '../services/hmsApi';
import {
  BookingStatus,
  HousekeepingStatus,
  RoomStatus,
  normalizeBookingStatus,
  normalizeHousekeepingStatus,
  normalizeRoomStatus,
} from '../lib/enums';
import { useHotel } from '../context/HotelContext';
import { useToast } from '../components/ui/Toast';
import {
  BookingStatusBadge,
  HousekeepingStatusBadge,
  RoomStatusBadge,
} from '../components/ui/HmsBadges';
import CreateBookingModal from '../components/hms/CreateBookingModal';
import RecordPaymentModal from '../components/hms/RecordPaymentModal';
import type { AvailableRoomDto, BookingDto } from '../types/hms';

type DeskTab = 'arrivals' | 'inHouse' | 'pending' | 'history';

export default function FrontDesk() {
  const { formatMoney } = useHotel();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const today = format(new Date(), 'yyyy-MM-dd');
  const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd');

  const [tab, setTab] = useState<DeskTab>('arrivals');
  const [availCheckIn, setAvailCheckIn] = useState(today);
  const [availCheckOut, setAvailCheckOut] = useState(tomorrow);
  const [availGuests, setAvailGuests] = useState(1);
  const [availRoomTypeId, setAvailRoomTypeId] = useState('');
  const [showAvailability, setShowAvailability] = useState(false);

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingPreRoom, setBookingPreRoom] = useState<AvailableRoomDto | null>(null);
  const [paymentBooking, setPaymentBooking] = useState<BookingDto | null>(null);
  const [postCheckoutPrompt, setPostCheckoutPrompt] = useState<BookingDto | null>(null);

  const { data: bookings = [] } = useQuery({
    queryKey: ['bookings'],
    queryFn: () => bookingsApi.getAll(),
  });

  const { data: rooms = [] } = useQuery({
    queryKey: ['rooms'],
    queryFn: () => roomsApi.getAll(),
  });

  const { data: roomTypes = [] } = useQuery({
    queryKey: ['room-types'],
    queryFn: () => roomTypesApi.getAll(),
  });

  const validAvailDates = availCheckOut > availCheckIn;

  const { data: availableRooms = [], isFetching: searchingAvailability } = useQuery({
    queryKey: [
      'bookings',
      'availability',
      availCheckIn,
      availCheckOut,
      availGuests,
      availRoomTypeId,
    ],
    queryFn: () =>
      bookingsApi.checkAvailability({
        checkInDate: availCheckIn,
        checkOutDate: availCheckOut,
        numberOfGuests: availGuests,
        roomTypeId: availRoomTypeId ? Number(availRoomTypeId) : undefined,
      }),
    enabled: showAvailability && validAvailDates,
  });

  const roomById = useMemo(() => new Map(rooms.map((r) => [r.roomId, r])), [rooms]);

  const grouped = useMemo(() => {
    const arrivals: BookingDto[] = [];
    const inHouse: BookingDto[] = [];
    const pending: BookingDto[] = [];
    const history: BookingDto[] = [];

    for (const b of bookings) {
      const st = normalizeBookingStatus(b.bookingStatus);
      if (st === BookingStatus.Confirmed) arrivals.push(b);
      else if (st === BookingStatus.CheckedIn) inHouse.push(b);
      else if (st === BookingStatus.Pending) pending.push(b);
      else history.push(b);
    }

    return { arrivals, inHouse, pending, history };
  }, [bookings]);

  const statusMutation = useMutation({
    mutationFn: ({ booking, status }: { booking: BookingDto; status: BookingStatus }) =>
      bookingsApi.updateStatus(booking.bookingId, status),
    onSuccess: (_res, { booking, status }) => {
      toast('success', `Booking ${booking.bookingNumber} updated.`);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (status === BookingStatus.CheckedOut) {
        setPostCheckoutPrompt(booking);
      }
    },
  });

  const dispatchCleaning = useMutation({
    mutationFn: (booking: BookingDto) =>
      cleaningTasksApi.create({
        roomId: booking.roomId,
        taskDescription: `Turnover cleaning after checkout (${booking.bookingNumber})`,
      }),
    onSuccess: (_res, booking) => {
      toast('success', `Cleaning task created for Room ${booking.roomNumber}.`);
      queryClient.invalidateQueries({ queryKey: ['cleaning-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setPostCheckoutPrompt(null);
    },
  });

  const activeList = grouped[tab];

  const tabs: { key: DeskTab; label: string; count: number }[] = [
    { key: 'arrivals', label: 'Confirmed / Ready Check-In', count: grouped.arrivals.length },
    { key: 'inHouse', label: 'In-House Guests', count: grouped.inHouse.length },
    { key: 'pending', label: 'Pending Confirmation', count: grouped.pending.length },
    { key: 'history', label: 'Checked Out / Past', count: grouped.history.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-telivity-teal/10 text-telivity-teal">
            <ConciergeBell size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-telivity-navy">Front Desk Operations</h1>
            <p className="text-xs text-telivity-mid-grey">
              Instant availability lookup, check-ins, check-outs, and folio collection
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setBookingPreRoom(null);
            setBookingModalOpen(true);
          }}
          className="inline-flex items-center gap-2 bg-telivity-teal text-white rounded-xl px-4 py-2.5 text-sm font-semibold hover:bg-telivity-light-teal transition-colors"
        >
          <Plus size={16} /> Walk-In / New Booking
        </button>
      </div>

      {/* Live Availability Finder */}
      <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-telivity-navy flex items-center gap-2">
            <Search size={15} className="text-telivity-teal" /> Live Room Availability Search
          </h2>
          {showAvailability && (
            <button
              onClick={() => setShowAvailability(false)}
              className="text-xs text-telivity-mid-grey hover:text-telivity-navy"
            >
              Hide Results
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-telivity-slate mb-1">Check-In</label>
            <input
              type="date"
              value={availCheckIn}
              onChange={(e) => setAvailCheckIn(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-telivity-slate mb-1">Check-Out</label>
            <input
              type="date"
              value={availCheckOut}
              onChange={(e) => setAvailCheckOut(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-telivity-slate mb-1">Guests</label>
            <input
              type="number"
              min={1}
              max={20}
              value={availGuests}
              onChange={(e) => setAvailGuests(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-telivity-slate mb-1">Room Type</label>
            <select
              value={availRoomTypeId}
              onChange={(e) => setAvailRoomTypeId(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            >
              <option value="">Any Type</option>
              {roomTypes.map((rt) => (
                <option key={rt.roomTypeId} value={rt.roomTypeId}>
                  {rt.name}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={() => setShowAvailability(true)}
            disabled={!validAvailDates}
            className="bg-telivity-navy text-white rounded-lg px-4 py-2 text-sm font-semibold hover:bg-telivity-slate disabled:opacity-50 transition-colors"
          >
            Check Availability
          </button>
        </div>

        {!validAvailDates && (
          <p className="text-xs text-telivity-orange mt-2">
            Check-out date must be after check-in date.
          </p>
        )}

        {showAvailability && validAvailDates && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            {searchingAvailability ? (
              <p className="text-xs text-telivity-mid-grey py-3">Searching available rooms…</p>
            ) : availableRooms.length === 0 ? (
              <p className="text-xs text-telivity-mid-grey py-3">
                No rooms available for the selected dates and guest count.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {availableRooms.map((rm) => (
                  <div
                    key={rm.roomId}
                    className="border border-gray-200 rounded-xl p-3.5 hover:border-telivity-teal transition-colors flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-telivity-navy">
                          Room {rm.roomNumber}
                        </span>
                        <RoomStatusBadge status={rm.roomStatus} />
                      </div>
                      <p className="text-xs text-telivity-slate mt-1">
                        {rm.roomTypeName} · Floor {rm.floor}
                      </p>
                      <p className="text-xs text-telivity-mid-grey mt-0.5">
                        Capacity: {rm.capacity} guests · {formatMoney(rm.price)}/night
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setBookingPreRoom(rm);
                        setBookingModalOpen(true);
                      }}
                      className="w-full bg-telivity-teal/10 text-telivity-teal hover:bg-telivity-teal hover:text-white rounded-lg py-1.5 text-xs font-semibold transition-colors"
                    >
                      Book Room {rm.roomNumber}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Post-checkout Housekeeping prompt */}
      {postCheckoutPrompt && (
        <div className="bg-telivity-teal/10 border border-telivity-teal/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Sparkles size={18} className="text-telivity-teal mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-telivity-navy">
                Room {postCheckoutPrompt.roomNumber} was automatically marked Dirty on check-out.
              </p>
              <p className="text-xs text-telivity-slate">
                Want to dispatch a housekeeping turnover task right now?
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => dispatchCleaning.mutate(postCheckoutPrompt)}
              disabled={dispatchCleaning.isPending}
              className="bg-telivity-teal text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-telivity-light-teal"
            >
              {dispatchCleaning.isPending ? 'Creating…' : 'Create Cleaning Task'}
            </button>
            <button
              onClick={() => setPostCheckoutPrompt(null)}
              className="px-3 py-1.5 rounded-lg text-xs text-telivity-slate hover:bg-white/60"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Desk Tabs */}
      <div className="flex flex-wrap gap-1 bg-white rounded-xl shadow-sm p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 min-w-[160px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              tab === t.key
                ? 'bg-telivity-teal text-white'
                : 'text-telivity-slate hover:bg-telivity-light-grey'
            }`}
          >
            <span>{t.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${
                tab === t.key ? 'bg-white/20 text-white' : 'bg-telivity-light-grey text-telivity-navy'
              }`}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Bookings List */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-telivity-teal/5 border-b border-gray-100 text-left text-xs font-semibold text-telivity-slate uppercase">
                <th className="px-4 py-3">Booking #</th>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Room & Readiness</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3 text-right">Desk Actions</th>
              </tr>
            </thead>
            <tbody>
              {activeList.map((b, i) => {
                const st = normalizeBookingStatus(b.bookingStatus);
                const room = roomById.get(b.roomId);
                const roomBlockedForCheckIn =
                  room &&
                  [RoomStatus.Occupied, RoomStatus.Maintenance, RoomStatus.OutOfService].includes(
                    normalizeRoomStatus(room.status),
                  );
                const roomDirty =
                  room &&
                  normalizeHousekeepingStatus(room.housekeepingStatus) === HousekeepingStatus.Dirty;

                return (
                  <tr
                    key={b.bookingId}
                    className={`border-b border-gray-50 ${i % 2 === 1 ? 'bg-gray-50/40' : ''}`}
                  >
                    <td className="px-4 py-3 text-sm font-mono font-semibold text-telivity-navy">
                      {b.bookingNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-telivity-navy">{b.guestName}</p>
                      <p className="text-xs text-telivity-mid-grey">
                        {b.numberOfGuests} guest{b.numberOfGuests > 1 ? 's' : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-medium text-telivity-navy">
                          Rm {b.roomNumber}
                        </span>
                        {room && <RoomStatusBadge status={room.status} />}
                        {room && <HousekeepingStatusBadge status={room.housekeepingStatus} />}
                      </div>
                      {st === BookingStatus.Confirmed && roomDirty && (
                        <p className="text-[11px] text-telivity-orange mt-0.5">
                          Heads up: Room is marked Dirty
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-telivity-slate">
                      {b.checkInDate.slice(0, 10)} → {b.checkOutDate.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3">
                      <BookingStatusBadge status={st} />
                    </td>
                    <td className="px-4 py-3 text-right text-sm">
                      <p className="font-semibold text-telivity-navy">
                        {formatMoney(b.totalAmount)}
                      </p>
                      {b.remainingAmount > 0 ? (
                        <p className="text-xs text-telivity-orange font-semibold">
                          Due {formatMoney(b.remainingAmount)}
                        </p>
                      ) : (
                        <p className="text-xs text-telivity-dark-teal">Settled</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {b.remainingAmount > 0 &&
                          st !== BookingStatus.Cancelled &&
                          st !== BookingStatus.NoShow && (
                            <button
                              onClick={() => setPaymentBooking(b)}
                              className="inline-flex items-center gap-1 border border-gray-200 rounded-lg px-2.5 py-1 text-xs font-medium text-telivity-navy hover:border-telivity-teal"
                            >
                              <CreditCard size={12} /> Pay
                            </button>
                          )}

                        {st === BookingStatus.Pending && (
                          <>
                            <button
                              onClick={() =>
                                statusMutation.mutate({
                                  booking: b,
                                  status: BookingStatus.Confirmed,
                                })
                              }
                              disabled={statusMutation.isPending}
                              className="inline-flex items-center gap-1 bg-telivity-dark-teal text-white rounded-lg px-2.5 py-1 text-xs font-semibold hover:opacity-90"
                            >
                              <CheckCircle2 size={12} /> Confirm
                            </button>
                            <button
                              onClick={() =>
                                statusMutation.mutate({
                                  booking: b,
                                  status: BookingStatus.Cancelled,
                                })
                              }
                              disabled={statusMutation.isPending}
                              className="inline-flex items-center gap-1 border border-gray-200 text-telivity-slate rounded-lg px-2.5 py-1 text-xs font-medium hover:text-red-600"
                            >
                              <XCircle size={12} /> Cancel
                            </button>
                          </>
                        )}

                        {st === BookingStatus.Confirmed && (
                          <>
                            <button
                              onClick={() =>
                                statusMutation.mutate({
                                  booking: b,
                                  status: BookingStatus.CheckedIn,
                                })
                              }
                              disabled={statusMutation.isPending || !!roomBlockedForCheckIn}
                              title={
                                roomBlockedForCheckIn
                                  ? 'Room is currently Occupied, Maintenance, or Out of Service'
                                  : 'Check guest in'
                              }
                              className="inline-flex items-center gap-1 bg-telivity-teal text-white rounded-lg px-2.5 py-1 text-xs font-semibold hover:bg-telivity-light-teal disabled:opacity-40"
                            >
                              <LogIn size={12} /> Check In
                            </button>
                            <button
                              onClick={() =>
                                statusMutation.mutate({
                                  booking: b,
                                  status: BookingStatus.NoShow,
                                })
                              }
                              disabled={statusMutation.isPending}
                              className="inline-flex items-center gap-1 border border-gray-200 text-telivity-slate rounded-lg px-2 py-1 text-xs font-medium hover:text-telivity-orange"
                              title="Mark No-Show"
                            >
                              <UserX size={12} />
                            </button>
                          </>
                        )}

                        {st === BookingStatus.CheckedIn && (
                          <button
                            onClick={() =>
                              statusMutation.mutate({
                                booking: b,
                                status: BookingStatus.CheckedOut,
                              })
                            }
                            disabled={statusMutation.isPending}
                            className="inline-flex items-center gap-1 bg-telivity-deep-blue text-white rounded-lg px-2.5 py-1 text-xs font-semibold hover:opacity-90"
                          >
                            <LogOut size={12} /> Check Out
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {activeList.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-telivity-mid-grey">
                    No bookings in this view.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CreateBookingModal
        open={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        preselectedRoom={bookingPreRoom}
        initialCheckIn={availCheckIn}
        initialCheckOut={availCheckOut}
        initialGuests={availGuests}
      />
      <RecordPaymentModal
        open={!!paymentBooking}
        onClose={() => setPaymentBooking(null)}
        preselectedBooking={paymentBooking}
      />
    </div>
  );
}
