import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  CalendarDays,
} from 'lucide-react';
import { bookingsApi, guestsApi } from '../services/hmsApi';
import { useHotel } from '../context/HotelContext';
import { useToast } from '../components/ui/Toast';
import { BookingStatusBadge } from '../components/ui/HmsBadges';
import GuestFormModal from '../components/hms/GuestFormModal';
import type { GuestDto } from '../types/hms';

export default function Guests() {
  const { formatMoney } = useHotel();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedTerm, setDebouncedTerm] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<GuestDto | null>(null);
  const [selectedGuest, setSelectedGuest] = useState<GuestDto | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedTerm(searchTerm.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const { data: guests = [], isLoading } = useQuery({
    queryKey: ['guests', debouncedTerm],
    queryFn: () => (debouncedTerm ? guestsApi.search(debouncedTerm) : guestsApi.getAll()),
  });

  useEffect(() => {
    const action = searchParams.get('action');
    const guestIdParam = searchParams.get('guestId');
    if (action === 'new') {
      setEditingGuest(null);
      setFormOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      setSearchParams(next, { replace: true });
    }
    if (guestIdParam) {
      const idNum = Number(guestIdParam);
      const matched = guests.find((g) => g.guestId === idNum);
      if (matched) setSelectedGuest(matched);
      else if (!Number.isNaN(idNum) && idNum > 0) {
        guestsApi.getById(idNum).then(setSelectedGuest).catch(() => {});
      }
    }
  }, [searchParams, guests, setSearchParams]);

  const { data: guestBookings = [] } = useQuery({
    queryKey: ['bookings', 'guest', selectedGuest?.guestId],
    queryFn: () => bookingsApi.getAll({ guestId: selectedGuest!.guestId }),
    enabled: !!selectedGuest,
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: number) => guestsApi.remove(id),
    onSuccess: () => {
      toast('success', 'Guest deactivated successfully.');
      queryClient.invalidateQueries({ queryKey: ['guests'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setConfirmDeactivate(false);
      setSelectedGuest(null);
    },
  });

  function closeDrawer() {
    setSelectedGuest(null);
    setConfirmDeactivate(false);
    if (searchParams.has('guestId')) {
      const next = new URLSearchParams(searchParams);
      next.delete('guestId');
      setSearchParams(next, { replace: true });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-telivity-teal/10 text-telivity-teal">
            <Users size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-telivity-navy">Guest Directory</h1>
            <p className="text-xs text-telivity-mid-grey">
              {guests.length} active guest{guests.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setEditingGuest(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 bg-telivity-teal text-white rounded-xl px-4 py-2.5 text-sm font-semibold hover:bg-telivity-light-teal transition-colors"
        >
          <Plus size={16} /> New Guest
        </button>
      </div>

      {/* Live Search */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="relative max-w-md">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-telivity-mid-grey"
          />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search guests by name, phone, or email…"
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal"
          />
        </div>
      </div>

      {/* Guests Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-telivity-teal/5 border-b border-gray-100 text-left text-xs font-semibold text-telivity-slate uppercase">
                <th className="px-4 py-3">Full Name</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">ID Document</th>
                <th className="px-4 py-3">Address</th>
                <th className="px-4 py-3">Registered</th>
              </tr>
            </thead>
            <tbody>
              {guests.map((g, i) => (
                <tr
                  key={g.guestId}
                  onClick={() => {
                    setSelectedGuest(g);
                    setConfirmDeactivate(false);
                  }}
                  className={`border-b border-gray-50 cursor-pointer hover:bg-telivity-light-grey/60 transition-colors ${
                    i % 2 === 1 ? 'bg-gray-50/40' : ''
                  }`}
                >
                  <td className="px-4 py-3 text-sm font-semibold text-telivity-navy">
                    {g.fullName}
                  </td>
                  <td className="px-4 py-3 text-sm text-telivity-slate">{g.phone}</td>
                  <td className="px-4 py-3 text-sm text-telivity-slate">{g.email || '—'}</td>
                  <td className="px-4 py-3 text-xs text-telivity-slate">
                    {g.identificationNumber ? (
                      <span className="inline-flex items-center gap-1 bg-telivity-light-grey px-2 py-0.5 rounded font-mono">
                        {g.identificationType ?? 'ID'}: {g.identificationNumber}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-telivity-mid-grey max-w-[200px] truncate">
                    {g.address || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-telivity-mid-grey">
                    {g.createdAt ? g.createdAt.slice(0, 10) : '—'}
                  </td>
                </tr>
              ))}
              {!isLoading && guests.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-telivity-mid-grey">
                    {debouncedTerm
                      ? `No guests matching “${debouncedTerm}”.`
                      : 'No guests registered yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Guest Detail Slide-Over */}
      {selectedGuest && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/35" onClick={closeDrawer} />
          <div className="relative w-full max-w-md bg-white shadow-2xl overflow-y-auto flex flex-col">
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10">
              <div>
                <p className="text-xs text-telivity-mid-grey">Guest #{selectedGuest.guestId}</p>
                <h2 className="text-lg font-semibold text-telivity-navy">
                  {selectedGuest.fullName}
                </h2>
              </div>
              <button onClick={closeDrawer} className="p-1.5 rounded-lg hover:bg-telivity-light-grey">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setEditingGuest(selectedGuest);
                    setFormOpen(true);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 border border-gray-200 rounded-xl py-2 text-xs font-semibold text-telivity-navy hover:border-telivity-teal"
                >
                  <Pencil size={13} /> Edit Profile
                </button>
                <button
                  onClick={() => setConfirmDeactivate((v) => !v)}
                  className="inline-flex items-center justify-center gap-1.5 border border-red-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={13} /> Deactivate
                </button>
              </div>

              {confirmDeactivate && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 space-y-2.5 text-xs">
                  <p className="font-semibold text-red-700">
                    Deactivate {selectedGuest.fullName}?
                  </p>
                  <p className="text-red-600">
                    Guests with active bookings (Pending, Confirmed, or Checked In) cannot be
                    deactivated.
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => deactivateMutation.mutate(selectedGuest.guestId)}
                      disabled={deactivateMutation.isPending}
                      className="bg-red-600 text-white px-3 py-1.5 rounded-lg font-semibold"
                    >
                      {deactivateMutation.isPending ? 'Deactivating…' : 'Confirm Deactivate'}
                    </button>
                    <button
                      onClick={() => setConfirmDeactivate(false)}
                      className="px-3 py-1.5 rounded-lg text-telivity-slate hover:bg-white"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-telivity-light-grey/60 rounded-xl p-4 space-y-2.5 text-sm">
                <div className="flex items-center gap-2 text-telivity-navy">
                  <Phone size={14} className="text-telivity-teal" />
                  <span>{selectedGuest.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-telivity-slate">
                  <Mail size={14} className="text-telivity-teal" />
                  <span>{selectedGuest.email || 'No email on file'}</span>
                </div>
                <div className="flex items-start gap-2 text-telivity-slate">
                  <MapPin size={14} className="text-telivity-teal mt-0.5 flex-shrink-0" />
                  <span>{selectedGuest.address || 'No address on file'}</span>
                </div>
                <div className="flex items-center gap-2 text-telivity-slate">
                  <CreditCard size={14} className="text-telivity-teal" />
                  <span>
                    {selectedGuest.identificationNumber
                      ? `${selectedGuest.identificationType ?? 'ID'}: ${selectedGuest.identificationNumber}`
                      : 'No identification document recorded'}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-telivity-mid-grey mb-2 flex items-center gap-1.5">
                  <CalendarDays size={13} /> Booking History ({guestBookings.length})
                </h3>
                {guestBookings.length === 0 ? (
                  <p className="text-xs text-telivity-mid-grey bg-telivity-light-grey/50 rounded-xl p-4 text-center">
                    No stays or bookings recorded for this guest yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {guestBookings.map((b) => (
                      <button
                        key={b.bookingId}
                        onClick={() => navigate(`/bookings?bookingId=${b.bookingId}`)}
                        className="w-full text-left border border-gray-100 hover:border-telivity-teal rounded-xl p-3 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-semibold text-telivity-navy">
                            {b.bookingNumber} · Room {b.roomNumber}
                          </span>
                          <BookingStatusBadge status={b.bookingStatus} />
                        </div>
                        <div className="flex items-center justify-between text-xs text-telivity-slate mt-1.5">
                          <span>
                            {b.checkInDate.slice(0, 10)} → {b.checkOutDate.slice(0, 10)}
                          </span>
                          <span className="font-semibold text-telivity-navy">
                            {formatMoney(b.totalAmount)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <GuestFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        guest={editingGuest}
        onSuccess={(saved) => {
          if (selectedGuest && saved.guestId === selectedGuest.guestId) {
            setSelectedGuest(saved);
          }
        }}
      />
    </div>
  );
}
