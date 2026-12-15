import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import { CalendarDays, Check, Plus, Search, User } from 'lucide-react';
import Modal from '../ui/Modal';
import GuestFormModal from './GuestFormModal';
import { bookingsApi, guestsApi, roomTypesApi } from '../../services/hmsApi';
import { BookingStatus } from '../../lib/enums';
import { useHotel } from '../../context/HotelContext';
import { useToast } from '../ui/Toast';
import type { AvailableRoomDto, GuestDto } from '../../types/hms';

interface CreateBookingModalProps {
  open: boolean;
  onClose: () => void;
  preselectedRoom?: AvailableRoomDto | null;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: number;
}

export default function CreateBookingModal({
  open,
  onClose,
  preselectedRoom = null,
  initialCheckIn,
  initialCheckOut,
  initialGuests,
}: CreateBookingModalProps) {
  const { formatMoney } = useHotel();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const today = format(new Date(), 'yyyy-MM-dd');
  const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd');

  const [checkInDate, setCheckInDate] = useState(initialCheckIn ?? today);
  const [checkOutDate, setCheckOutDate] = useState(initialCheckOut ?? tomorrow);
  const [numberOfGuests, setNumberOfGuests] = useState(initialGuests ?? 1);
  const [roomTypeId, setRoomTypeId] = useState<string>('');
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [selectedGuest, setSelectedGuest] = useState<GuestDto | null>(null);
  const [guestSearch, setGuestSearch] = useState('');
  const [debouncedGuestSearch, setDebouncedGuestSearch] = useState('');
  const [confirmImmediately, setConfirmImmediately] = useState(true);
  const [newGuestOpen, setNewGuestOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCheckInDate(initialCheckIn ?? today);
    setCheckOutDate(initialCheckOut ?? tomorrow);
    setNumberOfGuests(initialGuests ?? 1);
    setRoomTypeId('');
    setSelectedRoomId(preselectedRoom?.roomId ?? null);
    setSelectedGuest(null);
    setGuestSearch('');
    setDebouncedGuestSearch('');
    setConfirmImmediately(true);
  }, [open, preselectedRoom, initialCheckIn, initialCheckOut, initialGuests, today, tomorrow]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedGuestSearch(guestSearch.trim()), 250);
    return () => clearTimeout(timer);
  }, [guestSearch]);

  const nights = useMemo(() => {
    try {
      const diff = differenceInCalendarDays(parseISO(checkOutDate), parseISO(checkInDate));
      return Number.isFinite(diff) ? diff : 0;
    } catch {
      return 0;
    }
  }, [checkInDate, checkOutDate]);

  const validDates = nights > 0;

  const { data: roomTypes = [] } = useQuery({
    queryKey: ['room-types'],
    queryFn: () => roomTypesApi.getAll(),
    enabled: open,
  });

  const { data: availableRooms = [], isFetching: roomsLoading } = useQuery({
    queryKey: ['bookings', 'availability', checkInDate, checkOutDate, numberOfGuests, roomTypeId],
    queryFn: () =>
      bookingsApi.checkAvailability({
        checkInDate,
        checkOutDate,
        numberOfGuests,
        roomTypeId: roomTypeId ? Number(roomTypeId) : undefined,
      }),
    enabled: open && validDates,
  });

  const { data: allGuests = [] } = useQuery({
    queryKey: ['guests'],
    queryFn: () => guestsApi.getAll(),
    enabled: open && debouncedGuestSearch.length === 0,
  });

  const { data: searchedGuests = [] } = useQuery({
    queryKey: ['guests', 'search', debouncedGuestSearch],
    queryFn: () => guestsApi.search(debouncedGuestSearch),
    enabled: open && debouncedGuestSearch.length > 0,
  });

  const visibleGuests = debouncedGuestSearch.length > 0 ? searchedGuests : allGuests.slice(0, 12);

  const selectedRoom = useMemo(
    () => availableRooms.find((r) => r.roomId === selectedRoomId) ?? null,
    [availableRooms, selectedRoomId],
  );

  const estimatedTotal = selectedRoom && validDates ? selectedRoom.price * nights : 0;

  const createBooking = useMutation({
    mutationFn: async () => {
      const created = await bookingsApi.create({
        guestId: selectedGuest!.guestId,
        roomId: selectedRoom!.roomId,
        checkInDate,
        checkOutDate,
        numberOfGuests,
      });
      if (confirmImmediately) {
        await bookingsApi.updateStatus(created.bookingId, BookingStatus.Confirmed);
      }
      return created;
    },
    onSuccess: (created) => {
      toast(
        'success',
        confirmImmediately
          ? `Booking ${created.bookingNumber} created & confirmed.`
          : `Booking ${created.bookingNumber} created as Pending.`,
      );
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      onClose();
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedGuest || !selectedRoom || !validDates) return;
    createBooking.mutate();
  }

  return (
    <>
      <Modal open={open} onClose={onClose} title="Create New Booking" wide>
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Step 1: Stay Dates & Party */}
          <div className="bg-telivity-light-grey/60 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-telivity-slate flex items-center gap-1.5">
                <CalendarDays size={13} className="text-telivity-teal" /> 1. Stay Window & Capacity
              </span>
              {validDates && (
                <span className="text-xs font-semibold text-telivity-teal">
                  {nights} Night{nights > 1 ? 's' : ''}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-telivity-slate mb-1">
                  Check-In *
                </label>
                <input
                  type="date"
                  required
                  value={checkInDate}
                  onChange={(e) => {
                    setCheckInDate(e.target.value);
                    setSelectedRoomId(null);
                  }}
                  className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-telivity-slate mb-1">
                  Check-Out *
                </label>
                <input
                  type="date"
                  required
                  value={checkOutDate}
                  onChange={(e) => {
                    setCheckOutDate(e.target.value);
                    setSelectedRoomId(null);
                  }}
                  className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-telivity-slate mb-1">
                  Guests *
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={numberOfGuests}
                  onChange={(e) => {
                    setNumberOfGuests(Math.max(1, Math.min(20, Number(e.target.value) || 1)));
                    setSelectedRoomId(null);
                  }}
                  className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-telivity-slate mb-1">
                  Room Type
                </label>
                <select
                  value={roomTypeId}
                  onChange={(e) => {
                    setRoomTypeId(e.target.value);
                    setSelectedRoomId(null);
                  }}
                  className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
                >
                  <option value="">All types</option>
                  {roomTypes.map((rt) => (
                    <option key={rt.roomTypeId} value={rt.roomTypeId}>
                      {rt.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {!validDates && (
              <p className="text-xs text-telivity-orange font-medium">
                Check-out date must be after check-in date.
              </p>
            )}
          </div>

          {/* Step 2: Select Available Room */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-telivity-slate mb-2">
              2. Select Available Room ({availableRooms.length} available)
            </p>
            {roomsLoading ? (
              <p className="text-xs text-telivity-mid-grey py-4 text-center">
                Checking live room availability…
              </p>
            ) : availableRooms.length === 0 ? (
              <div className="border border-dashed border-gray-200 rounded-xl p-4 text-center text-xs text-telivity-mid-grey">
                No available rooms match these dates and guest count.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                {availableRooms.map((room) => {
                  const active = room.roomId === selectedRoomId;
                  return (
                    <button
                      key={room.roomId}
                      type="button"
                      onClick={() => setSelectedRoomId(room.roomId)}
                      className={`text-left p-3 rounded-xl border-2 transition-all ${
                        active
                          ? 'border-telivity-teal bg-telivity-teal/5'
                          : 'border-gray-100 hover:border-telivity-teal/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-telivity-navy">
                          Room {room.roomNumber}
                        </span>
                        <span className="text-xs font-semibold text-telivity-dark-teal">
                          {formatMoney(room.price)}/nt
                        </span>
                      </div>
                      <p className="text-xs text-telivity-slate mt-0.5">
                        {room.roomTypeName} · Floor {room.floor} · Max {room.capacity} guests
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 3: Select or Create Guest */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-telivity-slate flex items-center gap-1.5">
                <User size={13} className="text-telivity-teal" /> 3. Assign Guest *
              </p>
              <button
                type="button"
                onClick={() => setNewGuestOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-telivity-teal hover:underline"
              >
                <Plus size={13} /> New Guest
              </button>
            </div>

            {selectedGuest ? (
              <div className="flex items-center justify-between p-3 rounded-xl border-2 border-telivity-teal bg-telivity-teal/5">
                <div>
                  <p className="text-sm font-semibold text-telivity-navy flex items-center gap-1.5">
                    <Check size={14} className="text-telivity-teal" /> {selectedGuest.fullName}
                  </p>
                  <p className="text-xs text-telivity-slate">
                    {selectedGuest.phone} {selectedGuest.email ? `· ${selectedGuest.email}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedGuest(null)}
                  className="text-xs font-medium text-telivity-slate hover:text-telivity-navy underline"
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-telivity-mid-grey"
                  />
                  <input
                    value={guestSearch}
                    onChange={(e) => setGuestSearch(e.target.value)}
                    placeholder="Search guest by name, phone, or email…"
                    className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal"
                  />
                </div>
                <div className="max-h-36 overflow-y-auto border border-gray-100 rounded-xl divide-y divide-gray-50">
                  {visibleGuests.map((g) => (
                    <button
                      key={g.guestId}
                      type="button"
                      onClick={() => setSelectedGuest(g)}
                      className="w-full text-left px-3 py-2 hover:bg-telivity-light-grey/70 flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold text-telivity-navy">{g.fullName}</span>
                      <span className="text-telivity-mid-grey">{g.phone}</span>
                    </button>
                  ))}
                  {visibleGuests.length === 0 && (
                    <p className="px-3 py-4 text-xs text-telivity-mid-grey text-center">
                      No matching guests found. Click “+ New Guest” above to register them.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Summary & Submit */}
          <div className="border-t border-gray-100 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <label className="inline-flex items-center gap-2 text-xs text-telivity-navy cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmImmediately}
                  onChange={(e) => setConfirmImmediately(e.target.checked)}
                  className="rounded border-gray-300 accent-telivity-teal"
                />
                Confirm booking immediately (ready for check-in)
              </label>
              {selectedRoom && validDates && (
                <p className="text-sm font-semibold text-telivity-navy mt-1">
                  Estimated Total: <span className="text-telivity-teal">{formatMoney(estimatedTotal)}</span>{' '}
                  <span className="text-xs font-normal text-telivity-mid-grey">
                    ({nights} nights × {formatMoney(selectedRoom.price)})
                  </span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={!selectedGuest || !selectedRoom || !validDates || createBooking.isPending}
              className="bg-telivity-teal text-white rounded-xl px-6 py-2.5 text-sm font-semibold hover:bg-telivity-light-teal disabled:opacity-50 transition-colors"
            >
              {createBooking.isPending ? 'Creating Booking…' : 'Create Booking'}
            </button>
          </div>
        </form>
      </Modal>

      <GuestFormModal
        open={newGuestOpen}
        onClose={() => setNewGuestOpen(false)}
        onSuccess={(g) => setSelectedGuest(g)}
      />
    </>
  );
}
