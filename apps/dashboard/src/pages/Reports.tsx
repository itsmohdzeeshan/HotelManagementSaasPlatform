import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, subDays } from 'date-fns';
import {
  BarChart3,
  Percent,
  Wallet,
  CalendarDays,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { dashboardApi } from '../services/hmsApi';
import {
  BOOKING_STATUS_META,
  CLEANING_TASK_STATUS_META,
  HOUSEKEEPING_STATUS_META,
  PAYMENT_METHOD_META,
  ROOM_STATUS_META,
  RoomStatus,
  normalizeBookingStatus,
  normalizeCleaningTaskStatus,
  normalizeHousekeepingStatus,
  normalizePaymentMethod,
} from '../lib/enums';
import { useHotel } from '../context/HotelContext';
import KpiCard from '../components/ui/KpiCard';

export default function Reports() {
  const { formatMoney } = useHotel();
  const [fromDate, setFromDate] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [toDate, setToDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const invalidDates = Boolean(fromDate && toDate && toDate < fromDate);

  const { data: occupancy } = useQuery({
    queryKey: ['dashboard', 'occupancy-report'],
    queryFn: () => dashboardApi.getOccupancyReport(),
  });

  const { data: revenue } = useQuery({
    queryKey: ['dashboard', 'revenue-report', fromDate, toDate],
    queryFn: () =>
      dashboardApi.getRevenueReport({
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      }),
    enabled: !invalidDates,
  });

  const { data: bookingReport } = useQuery({
    queryKey: ['dashboard', 'booking-report', fromDate, toDate],
    queryFn: () =>
      dashboardApi.getBookingReport({
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      }),
    enabled: !invalidDates,
  });

  const { data: hkReport } = useQuery({
    queryKey: ['dashboard', 'housekeeping-report'],
    queryFn: () => dashboardApi.getHousekeepingReport(),
  });

  const bookingChartData = (bookingReport?.statusBreakdown ?? []).map((row) => {
    const meta = BOOKING_STATUS_META[normalizeBookingStatus(row.bookingStatus)];
    return { name: meta.label, count: row.count, color: meta.chartColor };
  });

  const revenueChartData = (revenue?.methodBreakdown ?? []).map((row) => {
    const meta = PAYMENT_METHOD_META[normalizePaymentMethod(row.paymentMethod)];
    return {
      name: meta.label,
      amount: row.totalAmount,
      count: row.paymentCount,
      color: meta.chartColor,
    };
  });

  const occupancyChartData = occupancy
    ? [
        {
          name: ROOM_STATUS_META[RoomStatus.Occupied].label,
          value: occupancy.occupiedRooms,
          color: ROOM_STATUS_META[RoomStatus.Occupied].chartColor,
        },
        {
          name: ROOM_STATUS_META[RoomStatus.Available].label,
          value: occupancy.availableRooms,
          color: ROOM_STATUS_META[RoomStatus.Available].chartColor,
        },
        {
          name: ROOM_STATUS_META[RoomStatus.Reserved].label,
          value: occupancy.reservedRooms,
          color: ROOM_STATUS_META[RoomStatus.Reserved].chartColor,
        },
        {
          name: ROOM_STATUS_META[RoomStatus.Maintenance].label,
          value: occupancy.maintenanceRooms,
          color: ROOM_STATUS_META[RoomStatus.Maintenance].chartColor,
        },
        {
          name: ROOM_STATUS_META[RoomStatus.OutOfService].label,
          value: occupancy.outOfServiceRooms,
          color: ROOM_STATUS_META[RoomStatus.OutOfService].chartColor,
        },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <div className="space-y-6">
      {/* Header & Date Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-telivity-teal/10 text-telivity-teal">
            <BarChart3 size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-telivity-navy">Analytics & Reports</h1>
            <p className="text-xs text-telivity-mid-grey">
              Live occupancy, revenue, booking status, and housekeeping operational metrics
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-2.5 flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              const today = format(new Date(), 'yyyy-MM-dd');
              setFromDate(today);
              setToDate(today);
            }}
            className="text-xs px-2.5 py-1.5 rounded-lg hover:bg-telivity-light-grey text-telivity-slate font-medium"
          >
            Today
          </button>
          <button
            onClick={() => {
              setFromDate(format(subDays(new Date(), 7), 'yyyy-MM-dd'));
              setToDate(format(new Date(), 'yyyy-MM-dd'));
            }}
            className="text-xs px-2.5 py-1.5 rounded-lg hover:bg-telivity-light-grey text-telivity-slate font-medium"
          >
            7 Days
          </button>
          <button
            onClick={() => {
              setFromDate(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
              setToDate(format(new Date(), 'yyyy-MM-dd'));
            }}
            className="text-xs px-2.5 py-1.5 rounded-lg hover:bg-telivity-light-grey text-telivity-slate font-medium"
          >
            30 Days
          </button>
          <button
            onClick={() => {
              setFromDate('');
              setToDate('');
            }}
            className="text-xs px-2.5 py-1.5 rounded-lg hover:bg-telivity-light-grey text-telivity-slate font-medium"
          >
            All Time
          </button>

          <div className="flex items-center gap-1.5 pl-2 border-l border-gray-200">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="border border-gray-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-telivity-teal"
            />
            <span className="text-xs text-telivity-mid-grey">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="border border-gray-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-telivity-teal"
            />
          </div>
        </div>
      </div>

      {invalidDates && (
        <p className="text-xs text-telivity-orange font-medium">
          “To” date cannot be earlier than “From” date.
        </p>
      )}

      {/* Top Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Occupancy Rate"
          value={occupancy ? `${occupancy.occupancyPercentage.toFixed(1)}%` : '—'}
          subtitle={`${occupancy?.occupiedRooms ?? 0} occupied · ${occupancy?.availableRooms ?? 0} available`}
          icon={Percent}
        />
        <KpiCard
          title="Revenue Collected"
          value={revenue ? formatMoney(revenue.totalCollected) : '—'}
          subtitle={`${revenue?.totalPayments ?? 0} payments in range`}
          icon={Wallet}
        />
        <KpiCard
          title="Average Payment"
          value={revenue ? formatMoney(revenue.averagePayment) : '—'}
          subtitle="Mean collection per transaction"
          icon={TrendingUp}
        />
        <KpiCard
          title="Bookings in Period"
          value={bookingReport?.totalBookings ?? 0}
          subtitle={`${hkReport?.totalTasks ?? 0} total cleaning tasks`}
          icon={CalendarDays}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Revenue Report */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="text-sm font-semibold text-telivity-navy mb-4 flex items-center gap-2">
            <Wallet size={16} className="text-telivity-teal" /> Revenue by Payment Method
          </h2>
          {revenueChartData.length === 0 ? (
            <p className="text-xs text-telivity-mid-grey py-16 text-center">
              No payment activity in the selected period.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueChartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f6" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val: number) => formatMoney(val)} />
                  <Bar dataKey="amount" fill="#06bdb4" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Booking Report */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="text-sm font-semibold text-telivity-navy mb-4 flex items-center gap-2">
            <CalendarDays size={16} className="text-telivity-teal" /> Booking Status Breakdown
          </h2>
          {bookingChartData.length === 0 ? (
            <p className="text-xs text-telivity-mid-grey py-16 text-center">
              No bookings created in the selected period.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bookingChartData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f6" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {bookingChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Occupancy Snapshot */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="text-sm font-semibold text-telivity-navy mb-4 flex items-center gap-2">
            <Percent size={16} className="text-telivity-teal" /> Live Room Occupancy Distribution
          </h2>
          {occupancyChartData.length === 0 ? (
            <p className="text-xs text-telivity-mid-grey py-16 text-center">No active rooms.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={occupancyChartData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {occupancyChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 text-xs">
                {occupancyChartData.map((d) => (
                  <div
                    key={d.name}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-telivity-light-grey/50"
                  >
                    <span className="flex items-center gap-2 text-telivity-slate">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: d.color }}
                      />
                      {d.name}
                    </span>
                    <span className="font-semibold text-telivity-navy">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Housekeeping Report */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="text-sm font-semibold text-telivity-navy mb-4 flex items-center gap-2">
            <Sparkles size={16} className="text-telivity-teal" /> Housekeeping Readiness & Tasks
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2">
              <p className="font-semibold text-telivity-mid-grey uppercase tracking-wider text-[10px]">
                Room Readiness ({hkReport?.totalRooms ?? 0} rooms)
              </p>
              {(hkReport?.roomStatusBreakdown ?? []).map((item) => {
                const meta =
                  HOUSEKEEPING_STATUS_META[normalizeHousekeepingStatus(item.housekeepingStatus)];
                return (
                  <div
                    key={meta.label}
                    className="flex items-center justify-between bg-telivity-light-grey/50 rounded-lg px-3 py-2"
                  >
                    <span className="font-medium text-telivity-navy">{meta.label}</span>
                    <span className="font-bold text-telivity-slate">{item.count}</span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-telivity-mid-grey uppercase tracking-wider text-[10px]">
                Cleaning Tasks ({hkReport?.totalTasks ?? 0} total)
              </p>
              {(hkReport?.taskStatusBreakdown ?? []).map((item) => {
                const meta =
                  CLEANING_TASK_STATUS_META[normalizeCleaningTaskStatus(item.cleaningTaskStatus)];
                return (
                  <div
                    key={meta.label}
                    className="flex items-center justify-between bg-telivity-light-grey/50 rounded-lg px-3 py-2"
                  >
                    <span className="font-medium text-telivity-navy">{meta.label}</span>
                    <span className="font-bold text-telivity-slate">{item.count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
