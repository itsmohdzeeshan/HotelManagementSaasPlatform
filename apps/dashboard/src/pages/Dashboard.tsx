import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Percent,
  Wallet,
  Clock,
  Sparkles,
  Plus,
  Users,
  CreditCard,
  DoorOpen,
  CalendarDays,
  ArrowRight,
  BedDouble,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { format } from 'date-fns';
import { dashboardApi } from '../services/hmsApi';
import { useHotel } from '../context/HotelContext';
import KpiCard from '../components/ui/KpiCard';
import { BookingStatusBadge } from '../components/ui/HmsBadges';
import CreateBookingModal from '../components/hms/CreateBookingModal';
import GuestFormModal from '../components/hms/GuestFormModal';
import RecordPaymentModal from '../components/hms/RecordPaymentModal';
import {
  BOOKING_STATUS_META,
  BookingStatus,
  PAYMENT_METHOD_META,
  ROOM_STATUS_META,
  RoomStatus,
  normalizePaymentMethod,
} from '../lib/enums';
import type { RecentBookingDto } from '../types/hms';

export default function Dashboard() {
  const { hotel, formatMoney } = useHotel();
  const navigate = useNavigate();

  const [newBookingOpen, setNewBookingOpen] = useState(false);
  const [newGuestOpen, setNewGuestOpen] = useState(false);
  const [paymentModalBooking, setPaymentModalBooking] = useState<RecentBookingDto | null>(null);
  const [genericPaymentOpen, setGenericPaymentOpen] = useState(false);

  const { data: overview, isLoading } = useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: () => dashboardApi.getOverview(),
    enabled: !!hotel,
  });

  const { data: occupancy } = useQuery({
    queryKey: ['dashboard', 'occupancy-report'],
    queryFn: () => dashboardApi.getOccupancyReport(),
    enabled: !!hotel,
  });

  const { data: revenue } = useQuery({
    queryKey: ['dashboard', 'revenue-report'],
    queryFn: () => dashboardApi.getRevenueReport(),
    enabled: !!hotel,
  });

  const { data: recentBookings = [] } = useQuery({
    queryKey: ['dashboard', 'recent-bookings'],
    queryFn: () => dashboardApi.getRecentBookings(8),
    enabled: !!hotel,
  });

  const roomChartData = overview
    ? [
        {
          name: ROOM_STATUS_META[RoomStatus.Available].label,
          value: overview.availableRooms,
          color: ROOM_STATUS_META[RoomStatus.Available].chartColor,
        },
        {
          name: ROOM_STATUS_META[RoomStatus.Occupied].label,
          value: overview.occupiedRooms,
          color: ROOM_STATUS_META[RoomStatus.Occupied].chartColor,
        },
        {
          name: ROOM_STATUS_META[RoomStatus.Reserved].label,
          value: overview.reservedRooms,
          color: ROOM_STATUS_META[RoomStatus.Reserved].chartColor,
        },
        {
          name: ROOM_STATUS_META[RoomStatus.Maintenance].label,
          value: overview.maintenanceRooms,
          color: ROOM_STATUS_META[RoomStatus.Maintenance].chartColor,
        },
        {
          name: ROOM_STATUS_META[RoomStatus.OutOfService].label,
          value: overview.outOfServiceRooms,
          color: ROOM_STATUS_META[RoomStatus.OutOfService].chartColor,
        },
      ].filter((d) => d.value > 0)
    : [];

  const bookingPipelineData = overview
    ? [
        {
          name: BOOKING_STATUS_META[BookingStatus.Pending].label,
          count: overview.pendingBookings,
        },
        {
          name: BOOKING_STATUS_META[BookingStatus.Confirmed].label,
          count: overview.confirmedBookings,
        },
        {
          name: BOOKING_STATUS_META[BookingStatus.CheckedIn].label,
          count: overview.checkedInBookings,
        },
        {
          name: BOOKING_STATUS_META[BookingStatus.CheckedOut].label,
          count: overview.checkedOutBookings,
        },
        {
          name: BOOKING_STATUS_META[BookingStatus.Cancelled].label,
          count: overview.cancelledBookings,
        },
        {
          name: BOOKING_STATUS_META[BookingStatus.NoShow].label,
          count: overview.noShowBookings,
        },
      ]
    : [];

  const paymentMethodData = (revenue?.methodBreakdown ?? []).map((m) => {
    const meta = PAYMENT_METHOD_META[normalizePaymentMethod(m.paymentMethod)];
    return {
      name: meta.label,
      amount: m.totalAmount,
      count: m.paymentCount,
      color: meta.chartColor,
    };
  });

  const activeCleaningCount = overview
    ? overview.pendingCleaningTasks +
      overview.assignedCleaningTasks +
      overview.inProgressCleaningTasks
    : 0;

  return (
    <div className="space-y-6">
      {/* Top Header + Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-telivity-teal/10 text-telivity-teal">
            <LayoutDashboard size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-telivity-navy">Executive Dashboard</h1>
            <p className="text-xs text-telivity-mid-grey">
              {hotel?.name} · {format(new Date(), 'EEEE, MMMM d, yyyy')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setNewBookingOpen(true)}
            className="inline-flex items-center gap-1.5 bg-telivity-teal text-white rounded-xl px-4 py-2 text-xs font-semibold hover:bg-telivity-light-teal transition-colors shadow-sm"
          >
            <Plus size={14} /> New Booking
          </button>
          <button
            onClick={() => setNewGuestOpen(true)}
            className="inline-flex items-center gap-1.5 bg-white border border-gray-200 text-telivity-navy rounded-xl px-3.5 py-2 text-xs font-semibold hover:border-telivity-teal transition-colors"
          >
            <Users size={14} className="text-telivity-teal" /> Add Guest
          </button>
          <button
            onClick={() => setGenericPaymentOpen(true)}
            className="inline-flex items-center gap-1.5 bg-white border border-gray-200 text-telivity-navy rounded-xl px-3.5 py-2 text-xs font-semibold hover:border-telivity-teal transition-colors"
          >
            <CreditCard size={14} className="text-telivity-dark-teal" /> Record Payment
          </button>
          <button
            onClick={() => navigate('/front-desk')}
            className="inline-flex items-center gap-1.5 bg-telivity-navy text-white rounded-xl px-3.5 py-2 text-xs font-semibold hover:bg-telivity-slate transition-colors"
          >
            Front Desk <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Live Occupancy"
          value={
            occupancy ? `${occupancy.occupancyPercentage.toFixed(1)}%` : isLoading ? '…' : '0.0%'
          }
          subtitle={`${overview?.occupiedRooms ?? 0} occupied of ${overview?.totalRooms ?? 0} total rooms`}
          icon={Percent}
          numericValue={occupancy?.occupancyPercentage}
          threshold={{ warnBelow: 30, goodAbove: 65 }}
        />
        <KpiCard
          title="Revenue Collected"
          value={overview ? formatMoney(overview.totalRevenueCollected) : '—'}
          subtitle={`${revenue?.totalPayments ?? 0} payments recorded`}
          icon={Wallet}
        />
        <KpiCard
          title="Outstanding Balances"
          value={overview ? formatMoney(overview.outstandingAmount) : '—'}
          subtitle={`${overview?.totalGuests ?? 0} active guest profiles`}
          icon={Clock}
          numericValue={overview && overview.outstandingAmount > 0 ? 10 : 100}
          threshold={{ warnBelow: 50 }}
        />
        <KpiCard
          title="Active Housekeeping"
          value={activeCleaningCount}
          subtitle={`${overview?.completedCleaningTasks ?? 0} completed · ${overview?.inspectedCleaningTasks ?? 0} inspected`}
          icon={Sparkles}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Room Status Breakdown */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-telivity-navy flex items-center gap-2">
              <DoorOpen size={16} className="text-telivity-teal" /> Room Inventory Status
            </h2>
            <button
              onClick={() => navigate('/rooms')}
              className="text-xs text-telivity-teal hover:underline font-medium"
            >
              Room Rack →
            </button>
          </div>
          {roomChartData.length === 0 ? (
            <div className="h-52 flex flex-col items-center justify-center text-center text-xs text-telivity-mid-grey">
              <BedDouble size={28} className="mb-2 opacity-40" />
              <p>No rooms configured yet.</p>
              <button
                onClick={() => navigate('/room-types')}
                className="mt-2 text-telivity-teal font-semibold hover:underline"
              >
                Create Room Types & Rooms
              </button>
            </div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={roomChartData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={3}
                  >
                    {roomChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="grid grid-cols-2 gap-1.5 mt-2">
            {roomChartData.map((d) => (
              <div key={d.name} className="flex items-center justify-between text-xs px-2 py-1 rounded bg-telivity-light-grey/50">
                <span className="flex items-center gap-1.5 text-telivity-slate truncate">
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: d.color }}
                  />
                  {d.name}
                </span>
                <span className="font-semibold text-telivity-navy">{d.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Booking Pipeline */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-telivity-navy flex items-center gap-2">
              <CalendarDays size={16} className="text-telivity-teal" /> Booking Pipeline
            </h2>
            <button
              onClick={() => navigate('/bookings')}
              className="text-xs text-telivity-teal hover:underline font-medium"
            >
              All ({overview?.totalBookings ?? 0}) →
            </button>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bookingPipelineData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f6" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#06bdb4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Method Mix */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-telivity-navy flex items-center gap-2">
              <CreditCard size={16} className="text-telivity-teal" /> Revenue by Method
            </h2>
            <button
              onClick={() => navigate('/payments')}
              className="text-xs text-telivity-teal hover:underline font-medium"
            >
              Ledger →
            </button>
          </div>
          {paymentMethodData.length === 0 ? (
            <div className="h-60 flex flex-col items-center justify-center text-xs text-telivity-mid-grey text-center">
              <Wallet size={28} className="mb-2 opacity-40" />
              No payments collected yet.
            </div>
          ) : (
            <div className="space-y-3">
              {paymentMethodData.map((item) => {
                const total = revenue?.totalCollected || 1;
                const pct = Math.round((item.amount / total) * 100);
                return (
                  <div key={item.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-telivity-navy">
                        {item.name}{' '}
                        <span className="font-normal text-telivity-mid-grey">({item.count})</span>
                      </span>
                      <span className="font-semibold text-telivity-slate">
                        {formatMoney(item.amount)} · {pct}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-telivity-light-grey overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-telivity-navy">Recent Bookings</h2>
          <button
            onClick={() => navigate('/bookings')}
            className="text-xs font-semibold text-telivity-teal hover:underline"
          >
            Manage All Bookings →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-telivity-teal/5 border-b border-gray-100 text-left text-xs font-semibold text-telivity-slate uppercase">
                <th className="px-4 py-3">Booking #</th>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Room</th>
                <th className="px-4 py-3">Stay Dates</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Due</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.map((b, i) => (
                <tr
                  key={b.bookingId}
                  onClick={() => navigate(`/bookings?bookingId=${b.bookingId}`)}
                  className={`border-b border-gray-50 cursor-pointer hover:bg-telivity-light-grey/50 ${
                    i % 2 === 1 ? 'bg-gray-50/50' : ''
                  }`}
                >
                  <td className="px-4 py-3 text-sm font-mono font-semibold text-telivity-navy">
                    {b.bookingNumber}
                  </td>
                  <td className="px-4 py-3 text-sm text-telivity-navy font-medium">
                    {b.guestName}
                  </td>
                  <td className="px-4 py-3 text-sm text-telivity-slate">Room {b.roomNumber}</td>
                  <td className="px-4 py-3 text-xs text-telivity-slate">
                    {b.checkInDate.slice(0, 10)} → {b.checkOutDate.slice(0, 10)}
                  </td>
                  <td className="px-4 py-3">
                    <BookingStatusBadge status={b.bookingStatus} />
                  </td>
                  <td className="px-4 py-3 text-sm text-right font-medium text-telivity-navy">
                    {formatMoney(b.totalAmount)}
                  </td>
                  <td className="px-4 py-3 text-sm text-right">
                    {b.remainingAmount > 0 ? (
                      <span className="text-telivity-orange font-semibold">
                        {formatMoney(b.remainingAmount)}
                      </span>
                    ) : (
                      <span className="text-telivity-dark-teal font-medium">Paid</span>
                    )}
                  </td>
                  <td
                    className="px-4 py-3 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {b.remainingAmount > 0 && (
                      <button
                        onClick={() => setPaymentModalBooking(b)}
                        className="text-xs font-semibold text-telivity-teal hover:underline"
                      >
                        Collect
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {recentBookings.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-telivity-mid-grey">
                    No bookings recorded yet. Click “New Booking” to create your first reservation.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CreateBookingModal open={newBookingOpen} onClose={() => setNewBookingOpen(false)} />
      <GuestFormModal open={newGuestOpen} onClose={() => setNewGuestOpen(false)} />
      <RecordPaymentModal
        open={genericPaymentOpen || !!paymentModalBooking}
        onClose={() => {
          setGenericPaymentOpen(false);
          setPaymentModalBooking(null);
        }}
        preselectedBooking={
          paymentModalBooking
            ? {
                bookingId: paymentModalBooking.bookingId,
                bookingNumber: paymentModalBooking.bookingNumber,
                guestName: paymentModalBooking.guestName,
                roomNumber: paymentModalBooking.roomNumber,
                totalAmount: paymentModalBooking.totalAmount,
                paidAmount: paymentModalBooking.paidAmount,
                remainingAmount: paymentModalBooking.remainingAmount,
                bookingStatus: paymentModalBooking.bookingStatus,
              }
            : null
        }
      />
    </div>
  );
}
