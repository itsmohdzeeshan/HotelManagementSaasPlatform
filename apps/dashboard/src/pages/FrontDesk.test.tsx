import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../components/ui/Toast';
import FrontDesk from './FrontDesk';
import { BookingStatus, HousekeepingStatus, RoomStatus } from '../lib/enums';

vi.mock('../context/HotelContext', () => ({
  useHotel: () => ({
    hotel: { hotelId: 1, name: 'Test Hotel' },
    formatMoney: (v: number) => `₹${v}`,
  }),
}));

vi.mock('../services/hmsApi', () => ({
  bookingsApi: {
    getAll: vi.fn(),
    checkAvailability: vi.fn(),
    updateStatus: vi.fn(),
  },
  roomsApi: { getAll: vi.fn() },
  roomTypesApi: { getAll: vi.fn() },
  guestsApi: { getAll: vi.fn(), search: vi.fn() },
  cleaningTasksApi: { create: vi.fn() },
  paymentsApi: { create: vi.fn() },
}));

import { bookingsApi, roomsApi, roomTypesApi } from '../services/hmsApi';

function renderFrontDesk() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  });
  return render(
    <MemoryRouter initialEntries={['/front-desk']}>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <FrontDesk />
        </ToastProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

describe('FrontDesk (.NET BookingsController integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (bookingsApi.getAll as any).mockResolvedValue([
      {
        bookingId: 1,
        bookingNumber: 'BK-20261210-ABCD1234',
        guestId: 1,
        guestName: 'David Miller',
        roomId: 1,
        roomNumber: '101',
        checkInDate: '2026-12-10T00:00:00Z',
        checkOutDate: '2026-12-12T00:00:00Z',
        numberOfGuests: 2,
        totalAmount: 9000,
        paidAmount: 0,
        remainingAmount: 9000,
        bookingStatus: BookingStatus.Confirmed,
        createdAt: '2026-12-10T00:00:00Z',
      },
    ]);
    (roomsApi.getAll as any).mockResolvedValue([
      {
        roomId: 1,
        hotelId: 1,
        roomTypeId: 1,
        roomTypeName: 'Deluxe',
        roomNumber: '101',
        floor: 1,
        price: 4500,
        status: RoomStatus.Available,
        housekeepingStatus: HousekeepingStatus.Clean,
        isActive: true,
      },
    ]);
    (roomTypesApi.getAll as any).mockResolvedValue([
      { roomTypeId: 1, name: 'Deluxe', capacity: 2, numberOfBeds: 1, numberOfBedrooms: 1, basePrice: 4500, isActive: true },
    ]);
    (bookingsApi.checkAvailability as any).mockResolvedValue([
      {
        roomId: 2,
        roomNumber: '202',
        floor: 2,
        roomTypeId: 1,
        roomTypeName: 'Deluxe',
        capacity: 2,
        price: 4500,
        roomStatus: RoomStatus.Available,
      },
    ]);
    (bookingsApi.updateStatus as any).mockResolvedValue({});
  });

  it('checks live room availability and checks in a confirmed booking', async () => {
    const user = userEvent.setup();
    renderFrontDesk();

    expect(await screen.findByText('David Miller')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Check Availability' }));
    expect(await screen.findByText('Room 202')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Check In/i }));
    await waitFor(() => {
      expect(bookingsApi.updateStatus).toHaveBeenCalledWith(1, BookingStatus.CheckedIn);
    });
  });
});
