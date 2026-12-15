import { useEffect, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Settings as SettingsIcon,
  Building2,
  AlertTriangle,
  Save,
  Coins,
} from 'lucide-react';
import { hotelsApi } from '../services/hmsApi';
import { CURRENCY_OPTIONS, useHotel } from '../context/HotelContext';
import { useToast } from '../components/ui/Toast';
import Modal from '../components/ui/Modal';

export default function Settings() {
  const { hotel, refreshHotel, currencyCode, setCurrencyCode } = useHotel();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [checkInTime, setCheckInTime] = useState('14:00');
  const [checkOutTime, setCheckOutTime] = useState('11:00');

  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  useEffect(() => {
    if (!hotel) return;
    setName(hotel.name);
    setAddress(hotel.address);
    setCity(hotel.city);
    setState(hotel.state);
    setCountry(hotel.country);
    setPhone(hotel.phone);
    setEmail(hotel.email);
    setCheckInTime(hotel.checkInTime.slice(0, 5));
    setCheckOutTime(hotel.checkOutTime.slice(0, 5));
  }, [hotel]);

  const patchHotel = useMutation({
    mutationFn: () =>
      hotelsApi.patchMyHotel({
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
      toast('success', 'Hotel details updated successfully.');
      await refreshHotel();
    },
  });

  const deactivateHotel = useMutation({
    mutationFn: () => hotelsApi.deactivateMyHotel(),
    onSuccess: async () => {
      toast('info', 'Hotel property deactivated.');
      setDeactivateOpen(false);
      await refreshHotel();
    },
  });

  function handleSave(e: FormEvent) {
    e.preventDefault();
    patchHotel.mutate();
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-telivity-teal/10 text-telivity-teal">
          <SettingsIcon size={22} />
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-telivity-navy">Hotel Settings</h1>
          <p className="text-xs text-telivity-mid-grey">
            Manage property details, check-in/out times, and display currency
          </p>
        </div>
      </div>

      {/* Property Profile */}
      <form onSubmit={handleSave} className="bg-white rounded-xl shadow-sm p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 className="text-sm font-semibold text-telivity-navy flex items-center gap-2">
            <Building2 size={16} className="text-telivity-teal" /> Property Information
          </h2>
          {hotel?.tenant && (
            <span className="text-xs text-telivity-mid-grey">
              Organization: <strong className="text-telivity-navy">{hotel.tenant.name}</strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Hotel Name *
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">Email *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">Phone *</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Address *
            </label>
            <input
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">City *</label>
            <input
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">State *</label>
            <input
              required
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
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
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">
                Check-In *
              </label>
              <input
                type="time"
                required
                value={checkInTime}
                onChange={(e) => setCheckInTime(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">
                Check-Out *
              </label>
              <input
                type="time"
                required
                value={checkOutTime}
                onChange={(e) => setCheckOutTime(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={patchHotel.isPending}
          className="inline-flex items-center gap-2 bg-telivity-teal text-white rounded-xl px-5 py-2.5 text-sm font-semibold hover:bg-telivity-light-teal disabled:opacity-50 transition-colors"
        >
          <Save size={15} />
          {patchHotel.isPending ? 'Saving Changes…' : 'Save Property Changes'}
        </button>
      </form>

      {/* Display Currency Preference */}
      <div className="bg-white rounded-xl shadow-sm p-6 space-y-3">
        <h2 className="text-sm font-semibold text-telivity-navy flex items-center gap-2">
          <Coins size={16} className="text-telivity-teal" /> Display Currency Formatting
        </h2>
        <p className="text-xs text-telivity-mid-grey">
          Select the currency symbol used across room rates, bookings, payments, and financial
          reports in this browser.
        </p>
        <select
          value={currencyCode}
          onChange={(e) => {
            setCurrencyCode(e.target.value);
            toast('success', `Display currency switched to ${e.target.value}.`);
          }}
          className="w-full sm:w-72 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
        >
          {CURRENCY_OPTIONS.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {/* Danger Zone */}
      <div className="bg-white rounded-xl shadow-sm border border-red-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-red-600 flex items-center gap-2">
            <AlertTriangle size={16} /> Deactivate Hotel Property
          </h2>
          <p className="text-xs text-telivity-slate mt-1">
            Soft-deactivates your hotel in the backend (`DELETE /api/Hotels/my-hotel`). All room,
            booking, and guest operations will become unavailable until reactivated in the database.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setConfirmText('');
            setDeactivateOpen(true);
          }}
          className="border border-red-300 text-red-600 hover:bg-red-50 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap"
        >
          Deactivate Hotel
        </button>
      </div>

      <Modal
        open={deactivateOpen}
        onClose={() => setDeactivateOpen(false)}
        title="Confirm Hotel Deactivation"
      >
        <div className="space-y-4">
          <p className="text-sm text-telivity-slate">
            Type <strong>{hotel?.name}</strong> below to confirm deactivating this hotel property.
          </p>
          <input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder={hotel?.name}
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-red-400"
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setDeactivateOpen(false)}
              className="px-4 py-2 rounded-xl border border-gray-200 text-sm text-telivity-slate"
            >
              Cancel
            </button>
            <button
              onClick={() => deactivateHotel.mutate()}
              disabled={confirmText !== hotel?.name || deactivateHotel.isPending}
              className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
            >
              {deactivateHotel.isPending ? 'Deactivating…' : 'Deactivate Permanently'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
