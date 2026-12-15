import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BedDouble, Plus, Pencil, Trash2, Users, DoorOpen } from 'lucide-react';
import { roomsApi, roomTypesApi } from '../services/hmsApi';
import { useHotel } from '../context/HotelContext';
import { useToast } from '../components/ui/Toast';
import Modal from '../components/ui/Modal';
import type { RoomTypeDto } from '../types/hms';

export default function RoomTypes() {
  const { formatMoney } = useHotel();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingType, setEditingType] = useState<RoomTypeDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RoomTypeDto | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [capacity, setCapacity] = useState('2');
  const [numberOfBeds, setNumberOfBeds] = useState('1');
  const [numberOfBedrooms, setNumberOfBedrooms] = useState('1');
  const [basePrice, setBasePrice] = useState('');

  const { data: roomTypes = [], isLoading } = useQuery({
    queryKey: ['room-types'],
    queryFn: () => roomTypesApi.getAll(),
  });

  const { data: rooms = [] } = useQuery({
    queryKey: ['rooms'],
    queryFn: () => roomsApi.getAll(),
  });

  const roomCountsByType = useMemo(() => {
    const map = new Map<number, number>();
    for (const r of rooms) {
      map.set(r.roomTypeId, (map.get(r.roomTypeId) ?? 0) + 1);
    }
    return map;
  }, [rooms]);

  function openCreate() {
    setEditingType(null);
    setName('');
    setDescription('');
    setCapacity('2');
    setNumberOfBeds('1');
    setNumberOfBedrooms('1');
    setBasePrice('');
    setModalOpen(true);
  }

  function openEdit(rt: RoomTypeDto) {
    setEditingType(rt);
    setName(rt.name);
    setDescription(rt.description ?? '');
    setCapacity(String(rt.capacity));
    setNumberOfBeds(String(rt.numberOfBeds));
    setNumberOfBedrooms(String(rt.numberOfBedrooms));
    setBasePrice(String(rt.basePrice));
    setModalOpen(true);
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        capacity: Number(capacity),
        numberOfBeds: Number(numberOfBeds),
        numberOfBedrooms: Number(numberOfBedrooms),
        basePrice: Number(basePrice),
      };
      if (editingType) {
        return roomTypesApi.patch(editingType.roomTypeId, payload);
      }
      return roomTypesApi.create(payload);
    },
    onSuccess: () => {
      toast('success', editingType ? 'Room type updated.' : 'Room type created.');
      queryClient.invalidateQueries({ queryKey: ['room-types'] });
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      setModalOpen(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => roomTypesApi.remove(id),
    onSuccess: () => {
      toast('success', 'Room type deactivated.');
      queryClient.invalidateQueries({ queryKey: ['room-types'] });
      setDeleteTarget(null);
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    saveMutation.mutate();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-telivity-teal/10 text-telivity-teal">
            <BedDouble size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-telivity-navy">Room Types & Categories</h1>
            <p className="text-xs text-telivity-mid-grey">
              Configure accommodation tiers, guest capacities, and base nightly tariffs
            </p>
          </div>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-telivity-teal text-white rounded-xl px-4 py-2.5 text-sm font-semibold hover:bg-telivity-light-teal transition-colors"
        >
          <Plus size={16} /> New Room Type
        </button>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roomTypes.map((rt) => {
          const linkedRooms = roomCountsByType.get(rt.roomTypeId) ?? 0;
          return (
            <div
              key={rt.roomTypeId}
              className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-telivity-navy">{rt.name}</h3>
                    <p className="text-xs text-telivity-mid-grey mt-0.5 line-clamp-2">
                      {rt.description || 'No description provided.'}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-telivity-teal whitespace-nowrap">
                    {formatMoney(rt.basePrice)}
                    <span className="text-[11px] font-normal text-telivity-mid-grey">/nt</span>
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                  <div className="bg-telivity-light-grey/60 rounded-lg py-2 px-1">
                    <p className="text-[10px] uppercase text-telivity-mid-grey flex items-center justify-center gap-1">
                      <Users size={11} /> Max Guests
                    </p>
                    <p className="text-sm font-semibold text-telivity-navy mt-0.5">
                      {rt.capacity}
                    </p>
                  </div>
                  <div className="bg-telivity-light-grey/60 rounded-lg py-2 px-1">
                    <p className="text-[10px] uppercase text-telivity-mid-grey">Beds</p>
                    <p className="text-sm font-semibold text-telivity-navy mt-0.5">
                      {rt.numberOfBeds}
                    </p>
                  </div>
                  <div className="bg-telivity-light-grey/60 rounded-lg py-2 px-1">
                    <p className="text-[10px] uppercase text-telivity-mid-grey">Bedrooms</p>
                    <p className="text-sm font-semibold text-telivity-navy mt-0.5">
                      {rt.numberOfBedrooms}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-telivity-slate font-medium">
                  <DoorOpen size={13} className="text-telivity-teal" /> {linkedRooms} active room
                  {linkedRooms === 1 ? '' : 's'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEdit(rt)}
                    className="inline-flex items-center gap-1 text-telivity-navy hover:text-telivity-teal font-semibold px-2 py-1 rounded-lg hover:bg-telivity-light-grey"
                  >
                    <Pencil size={12} /> Edit
                  </button>
                  <button
                    onClick={() => setDeleteTarget(rt)}
                    className="inline-flex items-center gap-1 text-red-600 hover:bg-red-50 font-semibold px-2 py-1 rounded-lg"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {!isLoading && roomTypes.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center text-sm text-telivity-mid-grey">
          No room types configured yet. Click “New Room Type” to create your first room category.
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingType ? `Edit ${editingType.name}` : 'Create Room Type'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Room Type Name *
            </label>
            <input
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Deluxe King Suite"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Spacious balcony view, work desk, rainfall shower…"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">
                Capacity *
              </label>
              <input
                type="number"
                min={1}
                max={20}
                required
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">Beds *</label>
              <input
                type="number"
                min={1}
                max={20}
                required
                value={numberOfBeds}
                onChange={(e) => setNumberOfBeds(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">
                Bedrooms *
              </label>
              <input
                type="number"
                min={1}
                max={20}
                required
                value={numberOfBedrooms}
                onChange={(e) => setNumberOfBedrooms(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Base Nightly Price *
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              required
              value={basePrice}
              onChange={(e) => setBasePrice(e.target.value)}
              placeholder="3500"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>

          <button
            type="submit"
            disabled={!name.trim() || saveMutation.isPending}
            className="w-full bg-telivity-teal text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-telivity-light-teal disabled:opacity-50"
          >
            {saveMutation.isPending
              ? 'Saving…'
              : editingType
                ? 'Save Room Type'
                : 'Create Room Type'}
          </button>
        </form>
      </Modal>

      {/* Deactivate confirmation */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Deactivate Room Type"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-telivity-slate">
              Are you sure you want to deactivate <strong>{deleteTarget.name}</strong>? Note that
              room types with active rooms cannot be deleted.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-sm text-telivity-slate"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteTarget.roomTypeId)}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deactivating…' : 'Deactivate'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
