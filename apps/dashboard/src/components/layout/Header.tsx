import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { Menu, LogOut, User, Search, RefreshCw, Building2, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { useHotel } from '../../context/HotelContext';
import { useAuth } from '../../context/AuthContext';
import CommandPalette, { useCommandPaletteShortcut } from '../search/CommandPalette';
import NotificationBell from '../notifications/NotificationBell';

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isFetching = useIsFetching();
  const { hotel } = useHotel();
  const { user, logout } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);

  useCommandPaletteShortcut(() => setSearchOpen(true));

  const formattedToday = format(new Date(), 'EEE, MMM d, yyyy');

  return (
    <>
      <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-3 sm:px-6 sticky top-0 z-30">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 -ml-1 rounded-lg hover:bg-telivity-light-grey"
            aria-label="Open menu"
          >
            <Menu size={20} className="text-telivity-slate" />
          </button>

          {hotel && (
            <button
              onClick={() => navigate('/settings')}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-telivity-teal text-sm font-medium transition-colors min-w-0"
              title="Hotel Settings"
            >
              <Building2 size={14} className="text-telivity-teal flex-shrink-0" />
              <span className="truncate max-w-[140px] sm:max-w-[220px] text-telivity-navy font-semibold">
                {hotel.name}
              </span>
              <span className="hidden xl:inline-flex items-center gap-1 text-[11px] text-telivity-mid-grey border-l border-gray-200 pl-2">
                <Clock size={11} />
                {hotel.checkInTime.slice(0, 5)} / {hotel.checkOutTime.slice(0, 5)}
              </span>
            </button>
          )}

          <button
            onClick={() => setSearchOpen(true)}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-telivity-teal text-sm text-telivity-mid-grey transition-colors min-w-[210px]"
          >
            <Search size={14} />
            <span className="flex-1 text-left">Search guests, bookings, rooms…</span>
            <kbd className="text-[10px] bg-telivity-light-grey px-1.5 py-0.5 rounded font-mono">⌘K</kbd>
          </button>

          <span className="text-xs text-telivity-mid-grey hidden md:inline">{formattedToday}</span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => queryClient.invalidateQueries()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-telivity-light-grey text-xs text-telivity-slate transition-colors"
            title="Refresh live data"
            aria-label="Refresh live data"
          >
            <RefreshCw
              size={14}
              className={isFetching > 0 ? 'animate-spin text-telivity-teal' : 'text-telivity-dark-teal'}
            />
            <span className="hidden sm:inline">{isFetching > 0 ? 'Syncing' : 'Synced'}</span>
          </button>

          <button
            onClick={() => setSearchOpen(true)}
            className="sm:hidden p-2 rounded-lg hover:bg-telivity-light-grey"
            aria-label="Search"
          >
            <Search size={18} className="text-telivity-slate" />
          </button>

          <NotificationBell />

          {user && (
            <div className="flex items-center gap-2 ml-1 pl-3 border-l border-gray-200">
              <div className="hidden sm:block text-right">
                <p className="text-xs font-semibold text-telivity-navy leading-tight">
                  {user.name || user.email}
                </p>
                <p className="text-[10px] text-telivity-mid-grey">Tenant #{user.tenantId ?? '—'}</p>
              </div>
              <User size={16} className="sm:hidden text-telivity-slate" />
              <button
                onClick={logout}
                className="p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={16} className="text-telivity-mid-grey hover:text-red-600" />
              </button>
            </div>
          )}
        </div>
      </header>

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
