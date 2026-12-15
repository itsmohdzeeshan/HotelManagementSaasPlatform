import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Modal from '../ui/Modal';
import { guestsApi } from '../../services/hmsApi';
import { useToast } from '../ui/Toast';
import type { GuestDto } from '../../types/hms';

interface GuestFormModalProps {
  open: boolean;
  onClose: () => void;
  guest?: GuestDto | null;
  onSuccess?: (guest: GuestDto) => void;
}

const ID_TYPES = ['Passport', 'National ID', 'Driver License', 'Aadhaar', 'Other'];

export default function GuestFormModal({
  open,
  onClose,
  guest = null,
  onSuccess,
}: GuestFormModalProps) {
  const isEdit = !!guest;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [identificationType, setIdentificationType] = useState('Passport');
  const [identificationNumber, setIdentificationNumber] = useState('');

  useEffect(() => {
    if (!open) return;
    if (guest) {
      setFullName(guest.fullName);
      setPhone(guest.phone);
      setEmail(guest.email ?? '');
      setAddress(guest.address ?? '');
      setIdentificationType(guest.identificationType || 'Passport');
      setIdentificationNumber(guest.identificationNumber ?? '');
    } else {
      setFullName('');
      setPhone('');
      setEmail('');
      setAddress('');
      setIdentificationType('Passport');
      setIdentificationNumber('');
    }
  }, [open, guest]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (isEdit && guest) {
        return guestsApi.patch(guest.guestId, {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          address: address.trim(),
          identificationType: identificationType.trim(),
          identificationNumber: identificationNumber.trim(),
        });
      }
      return guestsApi.create({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        identificationType: identificationNumber.trim() ? identificationType : undefined,
        identificationNumber: identificationNumber.trim() || undefined,
      });
    },
    onSuccess: (saved) => {
      toast('success', isEdit ? 'Guest profile updated.' : 'Guest created successfully.');
      queryClient.invalidateQueries({ queryKey: ['guests'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onSuccess?.(saved);
      onClose();
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) return;
    saveMutation.mutate();
  }

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Guest Profile' : 'Register New Guest'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-telivity-slate mb-1">Full Name *</label>
          <input
            required
            maxLength={100}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="David Miller"
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">Phone *</label>
            <input
              type="tel"
              required
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 9876543210"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">Email</label>
            <input
              type="email"
              maxLength={150}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="david@example.com"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-telivity-slate mb-1">Address</label>
          <input
            maxLength={250}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street, City, Postal Code"
            className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">ID Type</label>
            <select
              value={identificationType}
              onChange={(e) => setIdentificationType(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            >
              {ID_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">ID Number</label>
            <input
              maxLength={100}
              value={identificationNumber}
              onChange={(e) => setIdentificationNumber(e.target.value)}
              placeholder="Document number"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!fullName.trim() || !phone.trim() || saveMutation.isPending}
          className="w-full bg-telivity-teal text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-telivity-light-teal disabled:opacity-50 transition-colors"
        >
          {saveMutation.isPending
            ? 'Saving…'
            : isEdit
              ? 'Save Guest Details'
              : 'Create Guest'}
        </button>
      </form>
    </Modal>
  );
}
