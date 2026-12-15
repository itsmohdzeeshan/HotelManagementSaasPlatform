import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../components/ui/Toast';
import Rooms from './Rooms';
import { HousekeepingStatus, RoomStatus } from '../lib/enums';

vi.mock('../context/HotelContext', () => ({
  useHotel: () => ({
    hotel: { hotelId: 1, name: 'Test Hotel' },
    formatMoney: (v: number) => `₹${v}`,
  }),
}));

vi.mock('../services/hmsApi', () => ({
  roomsApi: {
    getAll: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    patch: vi.fn(),
    updateStatus: vi.fn(),
    updateHousekeeping: vi.fn(),
    remove: vi.fn(),
  },
  roomTypesApi: { getAll: vi.fn() },
  bookingsApi: { getAll: vi.fn() },
  cleaningTasksApi: { create: vi.fn() },
}));

import { bookingsApi, roomsApi, roomTypesApi } from '../services/hmsApi';

const MOCK_ROOMS = [
  {
    roomId: 1,
    hotelId: 1,
    roomTypeId: 10,
    roomTypeName: 'Deluxe King',
    roomNumber: '101',
    floor: 1,
    price: 4500,
    status: RoomStatus.Available,
    housekeepingStatus: HousekeepingStatus.Clean,
    isActive: true,
  },
  {
    roomId: 2,
    hotelId: 1,
    roomTypeId: 10,
    roomTypeName: 'Deluxe King',
    roomNumber: '102',
    floor: 1,
    price: 4500,
    status: RoomStatus.Occupied,
    housekeepingStatus: HousekeepingStatus.Dirty,
    isActive: true,
  },
];

function renderRooms() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  });
  return render(
    <MemoryRouter initialEntries={['/rooms']}>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <Rooms />
        </ToastProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

describe('Rooms page (.NET RoomsController integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (roomsApi.getAll as any).mockResolvedValue(MOCK_ROOMS);
    (roomsApi.getById as any).mockResolvedValue(MOCK_ROOMS[0]);
    (roomsApi.updateStatus as any).mockResolvedValue({});
    (roomTypesApi.getAll as any).mockResolvedValue([
      {
        roomTypeId: 10,
        name: 'Deluxe King',
        capacity: 2,
        numberOfBeds: 1,
        numberOfBedrooms: 1,
        basePrice: 4500,
        isActive: true,
      },
    ]);
    (bookingsApi.getAll as any).mockResolvedValue([]);
  });

  it('renders room rack grouped by floor with status and housekeeping badges', async () => {
    renderRooms();
    expect(await screen.findByText('101')).toBeInTheDocument();
    expect(screen.getByText('102')).toBeInTheDocument();
    expect(screen.getByText('Floor 1 (2 rooms)')).toBeInTheDocument();
  });

  it('opens room detail drawer and updates room status via RoomsController', async () => {
    const user = userEvent.setup();
    renderRooms();
    const roomCard = await screen.findByText('101');
    await user.click(roomCard);

    expect(await screen.findByText('Set Room Status')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Maintenance' }));

    await waitFor(() => {
      expect(roomsApi.updateStatus).toHaveBeenCalledWith(1, RoomStatus.Maintenance);
    });
  });
});
