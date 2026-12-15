import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Building2, Clock, LogOut, MapPin, Phone, Sparkles } from 'lucide-react';
import { hotelsApi } from '../../services/hmsApi';
import { useHotel } from '../../context/HotelContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../ui/Toast';

export default function HotelSetupWizard() {
  const { refreshHotel } = useHotel();
  const { user, logout } = useAuth();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('India');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(user?.email ?? '');
  const [checkInTime, setCheckInTime] = useState('14:00');
  const [checkOutTime, setCheckOutTime] = useState('11:00');

  const createHotel = useMutation({
    mutationFn: () =>
      hotelsApi.createHotel({
        name: name.trim(),
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        country: country.trim(),
        phone: phone.trim(),
        email: email.trim(),
        checkInTime,
        checkOutTime,
      }),
    onSuccess: async () => {
      toast('success', 'Hotel property configured! Welcome to your PMS.');
      await refreshHotel();
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    createHotel.mutate();
  }

  return (
    <div className="min-h-screen bg-telivity-light-grey flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="bg-telivity-navy text-white px-6 sm:px-8 py-6 flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs text-telivity-teal font-semibold uppercase tracking-wider">
              <Sparkles size={14} /> First-Time Setup
            </div>
            <h1 className="text-2xl font-semibold mt-1">Configure Your Hotel Property</h1>
            <p className="text-sm text-white/70 mt-1">
              Each tenant manages one dedicated property. Complete these details to unlock rooms,
              bookings, housekeeping, and billing.
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1.5 text-xs text-white/70 hover:text-white border border-white/15 rounded-lg px-3 py-1.5"
          >
            <LogOut size={13} /> Sign Out
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Hotel Name *
            </label>
            <div className="relative">
              <Building2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-telivity-mid-grey" />
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="The Grand Horizon Hotel & Spa"
                className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">
                Property Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="reservations@grandhorizon.com"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">
                Front Desk Phone *
              </label>
              <div className="relative">
                <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-telivity-mid-grey" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Street Address *
            </label>
            <div className="relative">
              <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-telivity-mid-grey" />
              <input
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="42 Marine Drive Boulevard"
                className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">City *</label>
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Mumbai"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">State *</label>
              <input
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="Maharashtra"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">
                Country *
              </label>
              <input
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="India"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-telivity-slate mb-1">
                <Clock size={13} className="text-telivity-teal" /> Standard Check-In Time *
              </label>
              <input
                type="time"
                required
                value={checkInTime}
                onChange={(e) => setCheckInTime(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-telivity-slate mb-1">
                <Clock size={13} className="text-telivity-orange" /> Standard Check-Out Time *
              </label>
              <input
                type="time"
                required
                value={checkOutTime}
                onChange={(e) => setCheckOutTime(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={createHotel.isPending}
            className="w-full bg-telivity-teal text-white font-semibold py-3 rounded-xl text-sm hover:bg-telivity-light-teal transition-colors disabled:opacity-50 shadow-sm"
          >
            {createHotel.isPending ? 'Creating Hotel…' : 'Launch Hotel Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
