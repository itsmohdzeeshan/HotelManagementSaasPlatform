import { beforeEach, describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test/helpers';
import Sidebar from './Sidebar';

const hotelState = vi.hoisted(() => ({
  hotel: {
    hotelId: 1,
    tenantId: 1,
    name: 'Grand Horizon',
    address: '42 Marine Drive',
    city: 'Mumbai',
    state: 'MH',
    country: 'India',
    phone: '+91 9876543210',
    email: 'desk@grandhorizon.com',
    checkInTime: '14:00:00',
    checkOutTime: '11:00:00',
    isActive: true,
    createdAt: '2026-12-01T00:00:00Z',
  } as any,
}));

vi.mock('../../context/HotelContext', () => ({
  useHotel: () => ({
    hotel: hotelState.hotel,
    formatMoney: (v: number) => `₹${v}`,
  }),
}));

describe('Sidebar', () => {
  beforeEach(() => {
    hotelState.hotel = {
      hotelId: 1,
      tenantId: 1,
      name: 'Grand Horizon',
      city: 'Mumbai',
      country: 'India',
    };
  });

  it('renders all 11 HMS navigation routes backed by the .NET controllers', () => {
    renderWithProviders(<Sidebar mobileOpen={false} onClose={() => {}} />);
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Front Desk' })).toHaveAttribute('href', '/front-desk');
    expect(screen.getByRole('link', { name: 'Bookings' })).toHaveAttribute('href', '/bookings');
    expect(screen.getByRole('link', { name: 'Guests' })).toHaveAttribute('href', '/guests');
    expect(screen.getByRole('link', { name: 'Rooms' })).toHaveAttribute('href', '/rooms');
    expect(screen.getByRole('link', { name: 'Room Types' })).toHaveAttribute('href', '/room-types');
    expect(screen.getByRole('link', { name: 'Housekeeping' })).toHaveAttribute('href', '/housekeeping');
    expect(screen.getByRole('link', { name: 'Payments & Billing' })).toHaveAttribute('href', '/payments');
    expect(screen.getByRole('link', { name: 'Reports' })).toHaveAttribute('href', '/reports');
    expect(screen.getByRole('link', { name: 'Staff & Team' })).toHaveAttribute('href', '/staff');
    expect(screen.getByRole('link', { name: 'Hotel Settings' })).toHaveAttribute('href', '/settings');
  });

  it('displays active hotel name and city/country tagline', () => {
    renderWithProviders(<Sidebar mobileOpen={false} onClose={() => {}} />);
    expect(screen.getByText('Grand Horizon')).toBeInTheDocument();
    expect(screen.getByText('Mumbai, India')).toBeInTheDocument();
  });

  it('falls back to HAIP branding when hotel is not yet loaded', () => {
    hotelState.hotel = null;
    renderWithProviders(<Sidebar mobileOpen={false} onClose={() => {}} />);
    expect(screen.getByText('HAIP')).toBeInTheDocument();
    expect(screen.getByText('Hotel AI Platform')).toBeInTheDocument();
  });

  it('has hidden sidebar by default on mobile (-translate-x-full)', () => {
    renderWithProviders(<Sidebar mobileOpen={false} onClose={() => {}} />);
    const aside = screen.getByRole('navigation', { name: /main/i }).closest('aside');
    expect(aside?.className).toContain('-translate-x-full');
  });

  it('shows sidebar when mobileOpen is true', () => {
    renderWithProviders(<Sidebar mobileOpen={true} onClose={() => {}} />);
    const aside = screen.getByRole('navigation', { name: /main/i }).closest('aside');
    expect(aside?.className).toContain('translate-x-0');
  });

  it('calls onClose when close button or a nav link is clicked', async () => {
    const onClose = vi.fn();
    renderWithProviders(<Sidebar mobileOpen={true} onClose={onClose} />);
    await userEvent.click(screen.getByLabelText('Close menu'));
    expect(onClose).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByText('Rooms'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
