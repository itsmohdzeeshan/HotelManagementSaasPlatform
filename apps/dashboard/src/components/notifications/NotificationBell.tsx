import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell, X, AlertTriangle, Sparkles, CalendarClock, CreditCard } from 'lucide-react';
import { dashboardApi, roomsApi } from '../../services/hmsApi';
import { useHotel } from '../../context/HotelContext';
import { HousekeepingStatus, normalizeHousekeepingStatus } from '../../lib/enums';

export default function NotificationBell({ className }: { className?: string }) {
  const { hotel, formatMoney } = useHotel();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const { data: overview } = useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: () => dashboardApi.getOverview(),
    enabled: !!hotel && hotel.isActive,
    refetchInterval: 60_000,
  });

  const { data: rooms = [] } = useQuery({
    queryKey: ['rooms', 'alerts'],
    queryFn: () => roomsApi.getAll(),
    enabled: !!hotel && hotel.isActive,
    refetchInterval: 60_000,
  });

  const alerts = useMemo(() => {
    const list: {
      id: string;
      title: string;
      message: string;
      severity: 'warning' | 'info';
      icon: typeof Bell;
      href: string;
    }[] = [];

    const dirtyRooms = rooms.filter(
      (r) => normalizeHousekeepingStatus(r.housekeepingStatus) === HousekeepingStatus.Dirty,
    );
    if (dirtyRooms.length > 0) {
      list.push({
        id: 'dirty-rooms',
        title: `${dirtyRooms.length} Dirty Room${dirtyRooms.length > 1 ? 's' : ''} Need Turnover`,
        message: `Rooms ${dirtyRooms.slice(0, 4).map((r) => r.roomNumber).join(', ')}${dirtyRooms.length > 4 ? '…' : ''}`,
        severity: 'warning',
        icon: Sparkles,
        href: '/housekeeping',
      });
    }

    if (overview && overview.pendingBookings > 0) {
      list.push({
        id: 'pending-bookings',
        title: `${overview.pendingBookings} Pending Booking${overview.pendingBookings > 1 ? 's' : ''}`,
        message: 'Awaiting front desk confirmation.',
        severity: 'info',
        icon: CalendarClock,
        href: '/front-desk',
      });
    }

    if (overview && overview.pendingCleaningTasks > 0) {
      list.push({
        id: 'pending-cleaning',
        title: `${overview.pendingCleaningTasks} Unassigned Cleaning Task${overview.pendingCleaningTasks > 1 ? 's' : ''}`,
        message: 'Ready to assign or start in Housekeeping.',
        severity: 'info',
        icon: Sparkles,
        href: '/housekeeping',
      });
    }

    if (overview && overview.outstandingAmount > 0) {
      list.push({
        id: 'outstanding-balance',
        title: 'Outstanding Folio Balances',
        message: `${formatMoney(overview.outstandingAmount)} pending collection across active bookings.`,
        severity: 'warning',
        icon: CreditCard,
        href: '/payments',
      });
    }

    if (overview && (overview.maintenanceRooms > 0 || overview.outOfServiceRooms > 0)) {
      const count = overview.maintenanceRooms + overview.outOfServiceRooms;
      list.push({
        id: 'oos-rooms',
        title: `${count} Room${count > 1 ? 's' : ''} Offline`,
        message: `${overview.maintenanceRooms} Maintenance · ${overview.outOfServiceRooms} Out of Service`,
        severity: 'warning',
        icon: AlertTriangle,
        href: '/rooms',
      });
    }

    return list;
  }, [overview, rooms, formatMoney]);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`relative p-2 rounded-lg hover:bg-telivity-light-grey transition-colors ${className ?? ''}`}
        aria-label="Operational Alerts"
        aria-expanded={open}
      >
        <Bell size={18} className="text-telivity-slate" />
        {alerts.length > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-telivity-orange text-white text-[10px] font-bold flex items-center justify-center">
            {alerts.length}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-lg border border-gray-200 z-50 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-telivity-navy">Operational Alerts</h3>
              <button
                onClick={() => setOpen(false)}
                className="p-1 rounded hover:bg-telivity-light-grey"
                aria-label="Close alerts"
              >
                <X size={14} className="text-telivity-mid-grey" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {alerts.length === 0 ? (
                <p className="px-4 py-8 text-sm text-telivity-mid-grey text-center">
                  All systems clear — no pending operational alerts.
                </p>
              ) : (
                <ul>
                  {alerts.map((a) => (
                    <li key={a.id}>
                      <button
                        onClick={() => {
                          navigate(a.href);
                          setOpen(false);
                        }}
                        className={`w-full text-left px-4 py-3 border-b border-gray-50 hover:bg-telivity-light-grey border-l-4 flex items-start gap-3 transition-colors ${
                          a.severity === 'warning'
                            ? 'border-l-telivity-orange bg-telivity-orange/[0.03]'
                            : 'border-l-telivity-teal bg-telivity-teal/[0.03]'
                        }`}
                      >
                        <a.icon
                          size={16}
                          className={`mt-0.5 flex-shrink-0 ${
                            a.severity === 'warning' ? 'text-telivity-orange' : 'text-telivity-teal'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-telivity-navy">{a.title}</p>
                          <p className="text-xs text-telivity-slate mt-0.5">{a.message}</p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
