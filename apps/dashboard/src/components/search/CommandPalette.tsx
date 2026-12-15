import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  CalendarDays,
  DoorOpen,
  Users,
  BedDouble,
  Plus,
  CreditCard,
  Sparkles,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { bookingsApi, guestsApi, roomsApi, roomTypesApi } from '../../services/hmsApi';
import { useHotel } from '../../context/HotelContext';
import { BOOKING_STATUS_META, ROOM_STATUS_META, normalizeBookingStatus, normalizeRoomStatus } from '../../lib/enums';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const { hotel, formatMoney } = useHotel();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 200);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setDebounced('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const { data: guestHits = [], isFetching: guestsFetching } = useQuery({
    queryKey: ['search', 'guests', debounced],
    queryFn: () => guestsApi.search(debounced),
    enabled: open && !!hotel && debounced.length >= 2,
  });

  const { data: allBookings = [] } = useQuery({
    queryKey: ['bookings', 'palette'],
    queryFn: () => bookingsApi.getAll(),
    enabled: open && !!hotel,
    staleTime: 30_000,
  });

  const { data: allRooms = [] } = useQuery({
    queryKey: ['rooms', 'palette'],
    queryFn: () => roomsApi.getAll(),
    enabled: open && !!hotel,
    staleTime: 30_000,
  });

  const { data: allRoomTypes = [] } = useQuery({
    queryKey: ['room-types', 'palette'],
    queryFn: () => roomTypesApi.getAll(),
    enabled: open && !!hotel,
    staleTime: 30_000,
  });

  const results = useMemo(() => {
    const term = debounced.toLowerCase();
    if (term.length < 2) return [];

    const items: {
      key: string;
      type: string;
      icon: typeof Users;
      title: string;
      subtitle: string;
      href: string;
    }[] = [];

    for (const g of guestHits.slice(0, 5)) {
      items.push({
        key: `guest-${g.guestId}`,
        type: 'Guest',
        icon: Users,
        title: g.fullName,
        subtitle: [g.phone, g.email].filter(Boolean).join(' · '),
        href: `/guests?guestId=${g.guestId}`,
      });
    }

    for (const b of allBookings) {
      if (
        b.bookingNumber.toLowerCase().includes(term) ||
        b.guestName.toLowerCase().includes(term) ||
        b.roomNumber.toLowerCase().includes(term)
      ) {
        const statusLabel = BOOKING_STATUS_META[normalizeBookingStatus(b.bookingStatus)].label;
        items.push({
          key: `booking-${b.bookingId}`,
          type: 'Booking',
          icon: CalendarDays,
          title: `${b.bookingNumber} · ${b.guestName}`,
          subtitle: `Room ${b.roomNumber} · ${statusLabel} · ${formatMoney(b.totalAmount)}`,
          href: `/bookings?bookingId=${b.bookingId}`,
        });
      }
      if (items.length >= 12) break;
    }

    for (const r of allRooms) {
      if (
        r.roomNumber.toLowerCase().includes(term) ||
        (r.roomTypeName ?? '').toLowerCase().includes(term)
      ) {
        const statusLabel = ROOM_STATUS_META[normalizeRoomStatus(r.status)].label;
        items.push({
          key: `room-${r.roomId}`,
          type: 'Room',
          icon: DoorOpen,
          title: `Room ${r.roomNumber}`,
          subtitle: `Floor ${r.floor} · ${r.roomTypeName ?? 'Standard'} · ${statusLabel}`,
          href: `/rooms?roomId=${r.roomId}`,
        });
      }
      if (items.length >= 16) break;
    }

    for (const rt of allRoomTypes) {
      if (rt.name.toLowerCase().includes(term)) {
        items.push({
          key: `roomtype-${rt.roomTypeId}`,
          type: 'Room Type',
          icon: BedDouble,
          title: rt.name,
          subtitle: `Capacity ${rt.capacity} · Base ${formatMoney(rt.basePrice)}/night`,
          href: '/room-types',
        });
      }
    }

    return items.slice(0, 15);
  }, [debounced, guestHits, allBookings, allRooms, allRoomTypes, formatMoney]);

  const quickActions = [
    { label: 'New Booking', icon: Plus, href: '/bookings?action=new' },
    { label: 'Front Desk Check-In / Availability', icon: CalendarDays, href: '/front-desk' },
    { label: 'Add New Guest', icon: Users, href: '/guests?action=new' },
    { label: 'Record Payment', icon: CreditCard, href: '/payments?action=new' },
    { label: 'Create Cleaning Task', icon: Sparkles, href: '/housekeeping?action=new' },
  ];

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (open) onClose();
      }
      if (e.key === 'Escape' && open) onClose();
    },
    [open, onClose],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[14vh] px-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
      <div
        className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden"
        role="dialog"
        aria-label="Global Command Search"
      >
        <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-gray-100">
          <Search size={18} className="text-telivity-mid-grey flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guests, booking numbers, rooms, or room types…"
            className="flex-1 text-sm outline-none text-telivity-navy placeholder:text-telivity-mid-grey"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-telivity-light-grey"
            aria-label="Close search"
          >
            <X size={16} className="text-telivity-mid-grey" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto">
          {debounced.length < 2 ? (
            <div className="p-3">
              <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-telivity-mid-grey">
                Quick Actions
              </p>
              <div className="mt-1 space-y-0.5">
                {quickActions.map((act) => (
                  <button
                    key={act.label}
                    onClick={() => {
                      navigate(act.href);
                      onClose();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-telivity-navy hover:bg-telivity-light-grey transition-colors text-left"
                  >
                    <act.icon size={15} className="text-telivity-teal" />
                    <span>{act.label}</span>
                  </button>
                ))}
              </div>
              <p className="px-2 pt-3 pb-1 text-[11px] text-telivity-mid-grey">
                Tip: Type at least 2 characters to search across guests, bookings, and rooms (⌘K / Ctrl+K).
              </p>
            </div>
          ) : guestsFetching && results.length === 0 ? (
            <p className="px-4 py-8 text-sm text-telivity-mid-grey text-center">Searching…</p>
          ) : results.length === 0 ? (
            <p className="px-4 py-8 text-sm text-telivity-mid-grey text-center">
              No matching records found for “{debounced}”.
            </p>
          ) : (
            <ul>
              {results.map((r) => (
                <li key={r.key}>
                  <button
                    className="w-full text-left px-4 py-2.5 hover:bg-telivity-light-grey transition-colors border-b border-gray-50 last:border-0 flex items-center gap-3"
                    onClick={() => {
                      navigate(r.href);
                      onClose();
                    }}
                  >
                    <div className="p-2 rounded-lg bg-telivity-teal/10 text-telivity-teal flex-shrink-0">
                      <r.icon size={15} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-semibold text-telivity-teal bg-telivity-teal/10 px-1.5 py-0.5 rounded">
                          {r.type}
                        </span>
                        <span className="text-sm font-medium text-telivity-navy truncate">
                          {r.title}
                        </span>
                      </div>
                      <p className="text-xs text-telivity-mid-grey mt-0.5 truncate">{r.subtitle}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export function useCommandPaletteShortcut(onOpen: () => void) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpen();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onOpen]);
}
