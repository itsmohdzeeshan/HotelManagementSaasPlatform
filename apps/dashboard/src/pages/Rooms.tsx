import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DoorOpen,
  LayoutGrid,
  List,
  Plus,
  X,
  Pencil,
  Trash2,
  Sparkles,
  BedDouble,
} from 'lucide-react';
import {
  bookingsApi,
  cleaningTasksApi,
  roomsApi,
  roomTypesApi,
} from '../services/hmsApi';
import {
  BookingStatus,
  HOUSEKEEPING_STATUS_META,
  HousekeepingStatus,
  ROOM_STATUS_META,
  RoomStatus,
  normalizeBookingStatus,
  normalizeHousekeepingStatus,
  normalizeRoomStatus,
} from '../lib/enums';
import { useHotel } from '../context/HotelContext';
import { useToast } from '../components/ui/Toast';
import { HousekeepingStatusBadge, RoomStatusBadge } from '../components/ui/HmsBadges';
import Modal from '../components/ui/Modal';
import type { RoomDto } from '../types/hms';

export default function Rooms() {
  const { formatMoney } = useHotel();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [view, setView] = useState<'rack' | 'list'>('rack');
  const [floorFilter, setFloorFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [hkFilter, setHkFilter] = useState('');

  const [selectedRoom, setSelectedRoom] = useState<RoomDto | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Create form
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [newFloor, setNewFloor] = useState('1');
  const [newRoomTypeId, setNewRoomTypeId] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newStatus, setNewStatus] = useState<RoomStatus>(RoomStatus.Available);
  const [newHkStatus, setNewHkStatus] = useState<HousekeepingStatus>(HousekeepingStatus.Clean);

  // Edit form
  const [editRoomNumber, setEditRoomNumber] = useState('');
  const [editRoomTypeId, setEditRoomTypeId] = useState('');
  const [editPrice, setEditPrice] = useState('');

  const { data: rooms = [], isLoading } = useQuery({
    queryKey: ['rooms', floorFilter, typeFilter, statusFilter, hkFilter],
    queryFn: () =>
      roomsApi.getAll({
        floor: floorFilter !== '' ? Number(floorFilter) : undefined,
        roomTypeId: typeFilter !== '' ? Number(typeFilter) : undefined,
        status: statusFilter !== '' ? (Number(statusFilter) as RoomStatus) : undefined,
        housekeepingStatus:
          hkFilter !== '' ? (Number(hkFilter) as HousekeepingStatus) : undefined,
      }),
  });

  const { data: allRoomsUnfiltered = [] } = useQuery({
    queryKey: ['rooms'],
    queryFn: () => roomsApi.getAll(),
  });

  const { data: roomTypes = [] } = useQuery({
    queryKey: ['room-types'],
    queryFn: () => roomTypesApi.getAll(),
  });

  const { data: activeBookings = [] } = useQuery({
    queryKey: ['bookings', 'active-rooms'],
    queryFn: () => bookingsApi.getAll(),
  });

  useEffect(() => {
    const roomIdParam = searchParams.get('roomId');
    if (roomIdParam) {
      const id = Number(roomIdParam);
      const found = rooms.find((r) => r.roomId === id);
      if (found) setSelectedRoom(found);
      else if (!Number.isNaN(id) && id > 0) {
        roomsApi.getById(id).then(setSelectedRoom).catch(() => {});
      }
    }
  }, [searchParams, rooms]);

  const activeBookingByRoom = useMemo(() => {
    const map = new Map<number, (typeof activeBookings)[number]>();
    for (const b of activeBookings) {
      const st = normalizeBookingStatus(b.bookingStatus);
      if (st === BookingStatus.CheckedIn || st === BookingStatus.Confirmed) {
        if (!map.has(b.roomId) || st === BookingStatus.CheckedIn) {
          map.set(b.roomId, b);
        }
      }
    }
    return map;
  }, [activeBookings]);

  const availableFloors = useMemo(
    () => Array.from(new Set(allRoomsUnfiltered.map((r) => r.floor))).sort((a, b) => a - b),
    [allRoomsUnfiltered],
  );

  const roomsByFloor = useMemo(() => {
    const map = new Map<number, RoomDto[]>();
    for (const r of rooms) {
      const list = map.get(r.floor) ?? [];
      list.push(r);
      map.set(r.floor, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a - b);
  }, [rooms]);

  const statusCounts = useMemo(() => {
    const counts = new Map<RoomStatus, number>();
    for (const r of allRoomsUnfiltered) {
      const st = normalizeRoomStatus(r.status);
      counts.set(st, (counts.get(st) ?? 0) + 1);
    }
    return counts;
  }, [allRoomsUnfiltered]);

  const createRoom = useMutation({
    mutationFn: () =>
      roomsApi.create({
        roomNumber: newRoomNumber.trim(),
        floor: Number(newFloor) || 0,
        roomTypeId: Number(newRoomTypeId),
        price: Number(newPrice),
        status: newStatus,
        housekeepingStatus: newHkStatus,
      }),
    onSuccess: () => {
      toast('success', `Room ${newRoomNumber.trim()} created.`);
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setCreateOpen(false);
      setNewRoomNumber('');
      setNewPrice('');
    },
  });

  const patchRoom = useMutation({
    mutationFn: () =>
      roomsApi.patch(selectedRoom!.roomId, {
        roomNumber: editRoomNumber.trim(),
        roomTypeId: Number(editRoomTypeId),
        price: Number(editPrice),
      }),
    onSuccess: async () => {
      toast('success', 'Room updated.');
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      const refreshed = await roomsApi.getById(selectedRoom!.roomId);
      setSelectedRoom(refreshed);
      setEditOpen(false);
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ roomId, status }: { roomId: number; status: RoomStatus }) =>
      roomsApi.updateStatus(roomId, status),
    onSuccess: async (_res, { roomId }) => {
      toast('success', 'Room status updated.');
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      const refreshed = await roomsApi.getById(roomId);
      setSelectedRoom(refreshed);
    },
  });

  const updateHk = useMutation({
    mutationFn: ({
      roomId,
      housekeepingStatus,
    }: {
      roomId: number;
      housekeepingStatus: HousekeepingStatus;
    }) => roomsApi.updateHousekeeping(roomId, housekeepingStatus),
    onSuccess: async (_res, { roomId }) => {
      toast('success', 'Housekeeping status updated.');
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      const refreshed = await roomsApi.getById(roomId);
      setSelectedRoom(refreshed);
    },
  });

  const deleteRoom = useMutation({
    mutationFn: (roomId: number) => roomsApi.remove(roomId),
    onSuccess: () => {
      toast('success', 'Room deactivated.');
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setConfirmDelete(false);
      setSelectedRoom(null);
    },
  });

  const createCleaningTask = useMutation({
    mutationFn: (room: RoomDto) =>
      cleaningTasksApi.create({
        roomId: room.roomId,
        taskDescription: `Routine cleaning for Room ${room.roomNumber}`,
      }),
    onSuccess: (_res, room) => {
      toast('success', `Cleaning task scheduled for Room ${room.roomNumber}.`);
      queryClient.invalidateQueries({ queryKey: ['cleaning-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  function openCreateModal() {
    const firstType = roomTypes[0];
    setNewRoomTypeId(firstType ? String(firstType.roomTypeId) : '');
    setNewPrice(firstType ? String(firstType.basePrice) : '');
    setNewRoomNumber('');
    setNewFloor('1');
    setNewStatus(RoomStatus.Available);
    setNewHkStatus(HousekeepingStatus.Clean);
    setCreateOpen(true);
  }

  function openEditModal(room: RoomDto) {
    setEditRoomNumber(room.roomNumber);
    setEditRoomTypeId(String(room.roomTypeId));
    setEditPrice(String(room.price));
    setEditOpen(true);
  }

  function closeDrawer() {
    setSelectedRoom(null);
    setConfirmDelete(false);
    if (searchParams.has('roomId')) {
      const next = new URLSearchParams(searchParams);
      next.delete('roomId');
      setSearchParams(next, { replace: true });
    }
  }

  function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    if (!newRoomNumber.trim() || !newRoomTypeId) return;
    createRoom.mutate();
  }

  function handleEditSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedRoom || !editRoomNumber.trim()) return;
    patchRoom.mutate();
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-telivity-teal/10 text-telivity-teal">
            <DoorOpen size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-telivity-navy">Rooms & Rack</h1>
            <p className="text-xs text-telivity-mid-grey">
              {allRoomsUnfiltered.length} active room{allRoomsUnfiltered.length === 1 ? '' : 's'} across{' '}
              {availableFloors.length} floor{availableFloors.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate('/room-types')}
            className="inline-flex items-center gap-1.5 bg-white border border-gray-200 text-telivity-navy rounded-xl px-3.5 py-2 text-xs font-semibold hover:border-telivity-teal"
          >
            <BedDouble size={14} className="text-telivity-teal" /> Room Types ({roomTypes.length})
          </button>
          <div className="flex bg-white border border-gray-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setView('rack')}
              className={`p-2 ${view === 'rack' ? 'bg-telivity-teal text-white' : 'text-telivity-slate hover:bg-telivity-light-grey'}`}
              title="Floor Rack View"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              onClick={() => setView('list')}
              className={`p-2 ${view === 'list' ? 'bg-telivity-teal text-white' : 'text-telivity-slate hover:bg-telivity-light-grey'}`}
              title="Table View"
            >
              <List size={16} />
            </button>
          </div>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 bg-telivity-teal text-white rounded-xl px-4 py-2 text-sm font-semibold hover:bg-telivity-light-teal transition-colors"
          >
            <Plus size={16} /> Add Room
          </button>
        </div>
      </div>

      {/* Status Summary Pills */}
      <div className="flex flex-wrap gap-2">
        {(Object.entries(ROOM_STATUS_META) as [string, { label: string }][]).map(([val]) => {
          const st = Number(val) as RoomStatus;
          const active = statusFilter === val;
          return (
            <button
              key={val}
              onClick={() => setStatusFilter(active ? '' : val)}
              className={`bg-white rounded-xl shadow-sm px-3 py-2 flex items-center gap-2 border transition-colors ${
                active ? 'border-telivity-teal ring-2 ring-telivity-teal/20' : 'border-transparent hover:border-gray-200'
              }`}
            >
              <RoomStatusBadge status={st} />
              <span className="text-sm font-semibold text-telivity-navy">
                {statusCounts.get(st) ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-xl shadow-sm p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">Floor</label>
          <select
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          >
            <option value="">All Floors</option>
            {availableFloors.map((f) => (
              <option key={f} value={f}>
                Floor {f}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">
            Room Type
          </label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          >
            <option value="">All Types</option>
            {roomTypes.map((rt) => (
              <option key={rt.roomTypeId} value={rt.roomTypeId}>
                {rt.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">
            Room Status
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          >
            <option value="">All Statuses</option>
            {(Object.entries(ROOM_STATUS_META) as [string, { label: string }][]).map(
              ([val, meta]) => (
                <option key={val} value={val}>
                  {meta.label}
                </option>
              ),
            )}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">
            Housekeeping
          </label>
          <select
            value={hkFilter}
            onChange={(e) => setHkFilter(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          >
            <option value="">All States</option>
            {(Object.entries(HOUSEKEEPING_STATUS_META) as [string, { label: string }][]).map(
              ([val, meta]) => (
                <option key={val} value={val}>
                  {meta.label}
                </option>
              ),
            )}
          </select>
        </div>
      </div>

      {/* Floor Rack View */}
      {view === 'rack' && (
        <div className="space-y-6">
          {roomsByFloor.map(([floor, floorRooms]) => (
            <div key={floor}>
              <h3 className="text-xs font-semibold text-telivity-slate uppercase tracking-wider mb-2.5">
                Floor {floor} ({floorRooms.length} rooms)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3">
                {floorRooms.map((room) => {
                  const st = normalizeRoomStatus(room.status);
                  const meta = ROOM_STATUS_META[st];
                  const activeStay = activeBookingByRoom.get(room.roomId);
                  return (
                    <button
                      key={room.roomId}
                      type="button"
                      onClick={() => {
                        setSelectedRoom(room);
                        setConfirmDelete(false);
                      }}
                      className={`text-left border-2 rounded-xl p-3.5 transition-all hover:shadow-md ${meta.cardClass}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-base font-bold text-telivity-navy">
                          {room.roomNumber}
                        </span>
                        <span className="text-[11px] font-semibold text-telivity-slate">
                          {formatMoney(room.price)}
                        </span>
                      </div>
                      <p className="text-[11px] text-telivity-slate truncate mt-0.5">
                        {room.roomTypeName ?? 'Standard'}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        <RoomStatusBadge status={st} className="text-[10px] px-2 py-0" />
                        <HousekeepingStatusBadge
                          status={room.housekeepingStatus}
                          className="text-[10px] px-2 py-0"
                        />
                      </div>
                      {activeStay && (
                        <p className="text-[11px] font-medium text-telivity-navy mt-2 truncate border-t border-black/5 pt-1.5">
                          {activeStay.guestName}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {!isLoading && rooms.length === 0 && (
            <div className="bg-white rounded-xl shadow-sm p-10 text-center text-sm text-telivity-mid-grey">
              {roomTypes.length === 0
                ? 'Start by creating a Room Type, then add rooms to your property.'
                : 'No rooms match your current filters.'}
            </div>
          )}
        </div>
      )}

      {/* List View */}
      {view === 'list' && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-telivity-teal/5 border-b border-gray-100 text-left text-xs font-semibold text-telivity-slate uppercase">
                  <th className="px-4 py-3">Room #</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Floor</th>
                  <th className="px-4 py-3 text-right">Rate / Night</th>
                  <th className="px-4 py-3">Room Status</th>
                  <th className="px-4 py-3">Housekeeping</th>
                  <th className="px-4 py-3">Current / Next Guest</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((r, i) => {
                  const activeStay = activeBookingByRoom.get(r.roomId);
                  return (
                    <tr
                      key={r.roomId}
                      onClick={() => {
                        setSelectedRoom(r);
                        setConfirmDelete(false);
                      }}
                      className={`border-b border-gray-50 cursor-pointer hover:bg-telivity-light-grey/60 ${
                        i % 2 === 1 ? 'bg-gray-50/40' : ''
                      }`}
                    >
                      <td className="px-4 py-3 text-sm font-semibold text-telivity-navy">
                        {r.roomNumber}
                      </td>
                      <td className="px-4 py-3 text-sm text-telivity-slate">
                        {r.roomTypeName ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-sm text-telivity-slate">Floor {r.floor}</td>
                      <td className="px-4 py-3 text-sm text-right font-medium text-telivity-navy">
                        {formatMoney(r.price)}
                      </td>
                      <td className="px-4 py-3">
                        <RoomStatusBadge status={r.status} />
                      </td>
                      <td className="px-4 py-3">
                        <HousekeepingStatusBadge status={r.housekeepingStatus} />
                      </td>
                      <td className="px-4 py-3 text-xs text-telivity-slate">
                        {activeStay ? `${activeStay.guestName} (${activeStay.bookingNumber})` : '—'}
                      </td>
                    </tr>
                  );
                })}
                {!isLoading && rooms.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-telivity-mid-grey">
                      No rooms found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Room Detail Slide-Over */}
      {selectedRoom && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/35" onClick={closeDrawer} />
          <div className="relative w-full max-w-md bg-white shadow-2xl overflow-y-auto flex flex-col">
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10">
              <div>
                <p className="text-xs text-telivity-mid-grey">Floor {selectedRoom.floor}</p>
                <h2 className="text-lg font-semibold text-telivity-navy">
                  Room {selectedRoom.roomNumber}
                </h2>
              </div>
              <button onClick={closeDrawer} className="p-1.5 rounded-lg hover:bg-telivity-light-grey">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <RoomStatusBadge status={selectedRoom.status} />
                  <HousekeepingStatusBadge status={selectedRoom.housekeepingStatus} />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => openEditModal(selectedRoom)}
                    className="inline-flex items-center gap-1 border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-telivity-navy hover:border-telivity-teal"
                  >
                    <Pencil size={12} /> Edit
                  </button>
                  <button
                    onClick={() => setConfirmDelete((v) => !v)}
                    className="inline-flex items-center gap-1 border border-red-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={12} /> Deactivate
                  </button>
                </div>
              </div>

              {confirmDelete && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-xs space-y-2">
                  <p className="font-semibold text-red-700">
                    Deactivate Room {selectedRoom.roomNumber}?
                  </p>
                  <p className="text-red-600">
                    Rooms with active bookings cannot be deactivated.
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => deleteRoom.mutate(selectedRoom.roomId)}
                      disabled={deleteRoom.isPending}
                      className="bg-red-600 text-white px-3 py-1.5 rounded-lg font-semibold"
                    >
                      {deleteRoom.isPending ? 'Deactivating…' : 'Confirm'}
                    </button>
                    <button
                      onClick={() => setConfirmDelete(false)}
                      className="px-3 py-1.5 rounded-lg text-telivity-slate"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 bg-telivity-light-grey/60 rounded-xl p-4 text-sm">
                <div>
                  <p className="text-xs text-telivity-mid-grey">Room Type</p>
                  <p className="font-semibold text-telivity-navy">
                    {selectedRoom.roomTypeName ?? '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-telivity-mid-grey">Nightly Rate</p>
                  <p className="font-semibold text-telivity-teal">
                    {formatMoney(selectedRoom.price)}
                  </p>
                </div>
              </div>

              {/* Room Status Switcher */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-telivity-mid-grey mb-2">
                  Set Room Status
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.entries(ROOM_STATUS_META) as [string, { label: string }][]).map(
                    ([val, meta]) => {
                      const st = Number(val) as RoomStatus;
                      const current = normalizeRoomStatus(selectedRoom.status) === st;
                      return (
                        <button
                          key={val}
                          disabled={current || updateStatus.isPending}
                          onClick={() =>
                            updateStatus.mutate({ roomId: selectedRoom.roomId, status: st })
                          }
                          className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                            current
                              ? 'border-telivity-teal bg-telivity-teal/10 text-telivity-teal cursor-default'
                              : 'border-gray-200 text-telivity-slate hover:border-telivity-teal'
                          }`}
                        >
                          {meta.label}
                        </button>
                      );
                    },
                  )}
                </div>
              </div>

              {/* Housekeeping Status Switcher */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-telivity-mid-grey">
                    Set Housekeeping Status
                  </p>
                  <button
                    onClick={() => createCleaningTask.mutate(selectedRoom)}
                    disabled={createCleaningTask.isPending}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-telivity-teal hover:underline"
                  >
                    <Sparkles size={12} /> Schedule Cleaning Task
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.entries(HOUSEKEEPING_STATUS_META) as [string, { label: string }][]).map(
                    ([val, meta]) => {
                      const hk = Number(val) as HousekeepingStatus;
                      const current =
                        normalizeHousekeepingStatus(selectedRoom.housekeepingStatus) === hk;
                      return (
                        <button
                          key={val}
                          disabled={current || updateHk.isPending}
                          onClick={() =>
                            updateHk.mutate({
                              roomId: selectedRoom.roomId,
                              housekeepingStatus: hk,
                            })
                          }
                          className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                            current
                              ? 'border-telivity-teal bg-telivity-teal/10 text-telivity-teal cursor-default'
                              : 'border-gray-200 text-telivity-slate hover:border-telivity-teal'
                          }`}
                        >
                          {meta.label}
                        </button>
                      );
                    },
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Room Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Room">
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">
                Room Number *
              </label>
              <input
                required
                maxLength={20}
                value={newRoomNumber}
                onChange={(e) => setNewRoomNumber(e.target.value)}
                placeholder="101"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">Floor *</label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={newFloor}
                onChange={(e) => setNewFloor(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Room Type *
            </label>
            <select
              required
              value={newRoomTypeId}
              onChange={(e) => {
                setNewRoomTypeId(e.target.value);
                const rt = roomTypes.find((t) => String(t.roomTypeId) === e.target.value);
                if (rt && !newPrice) setNewPrice(String(rt.basePrice));
              }}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            >
              <option value="">Select room type…</option>
              {roomTypes.map((rt) => (
                <option key={rt.roomTypeId} value={rt.roomTypeId}>
                  {rt.name} (Base: {formatMoney(rt.basePrice)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Nightly Price *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="2500"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">
                Initial Room Status
              </label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(Number(e.target.value) as RoomStatus)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
              >
                {(Object.entries(ROOM_STATUS_META) as [string, { label: string }][]).map(
                  ([val, meta]) => (
                    <option key={val} value={val}>
                      {meta.label}
                    </option>
                  ),
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">
                Initial Housekeeping
              </label>
              <select
                value={newHkStatus}
                onChange={(e) => setNewHkStatus(Number(e.target.value) as HousekeepingStatus)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
              >
                {(Object.entries(HOUSEKEEPING_STATUS_META) as [string, { label: string }][]).map(
                  ([val, meta]) => (
                    <option key={val} value={val}>
                      {meta.label}
                    </option>
                  ),
                )}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={!newRoomNumber.trim() || !newRoomTypeId || createRoom.isPending}
            className="w-full bg-telivity-teal text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-telivity-light-teal disabled:opacity-50"
          >
            {createRoom.isPending ? 'Creating Room…' : 'Create Room'}
          </button>
        </form>
      </Modal>

      {/* Edit Room Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`Edit Room ${selectedRoom?.roomNumber ?? ''}`}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Room Number *
            </label>
            <input
              required
              maxLength={20}
              value={editRoomNumber}
              onChange={(e) => setEditRoomNumber(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Room Type *
            </label>
            <select
              required
              value={editRoomTypeId}
              onChange={(e) => setEditRoomTypeId(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            >
              {roomTypes.map((rt) => (
                <option key={rt.roomTypeId} value={rt.roomTypeId}>
                  {rt.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Nightly Price *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={editPrice}
              onChange={(e) => setEditPrice(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>
          <button
            type="submit"
            disabled={patchRoom.isPending}
            className="w-full bg-telivity-teal text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-telivity-light-teal disabled:opacity-50"
          >
            {patchRoom.isPending ? 'Saving…' : 'Save Room Details'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
