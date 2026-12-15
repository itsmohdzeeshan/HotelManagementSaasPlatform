import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ConciergeBell,
  CalendarDays,
  Users,
  DoorOpen,
  BedDouble,
  Sparkles,
  CreditCard,
  BarChart3,
  UserCog,
  Settings,
  Building2,
  X,
} from 'lucide-react';
import { useHotel } from '../../context/HotelContext';

type NavItem = {
  to: string;
  icon: typeof LayoutDashboard;
  label: string;
  end?: boolean;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Operations',
    items: [
      { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
      { to: '/front-desk', icon: ConciergeBell, label: 'Front Desk' },
      { to: '/bookings', icon: CalendarDays, label: 'Bookings' },
      { to: '/guests', icon: Users, label: 'Guests' },
    ],
  },
  {
    title: 'Property & Rooms',
    items: [
      { to: '/rooms', icon: DoorOpen, label: 'Rooms' },
      { to: '/room-types', icon: BedDouble, label: 'Room Types' },
      { to: '/housekeeping', icon: Sparkles, label: 'Housekeeping' },
    ],
  },
  {
    title: 'Finance & Insights',
    items: [
      { to: '/payments', icon: CreditCard, label: 'Payments & Billing' },
      { to: '/reports', icon: BarChart3, label: 'Reports' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { to: '/staff', icon: UserCog, label: 'Staff & Team' },
      { to: '/settings', icon: Settings, label: 'Hotel Settings' },
    ],
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  const { hotel } = useHotel();

  const brandName = hotel?.name || 'HAIP';
  const tagline = hotel ? `${hotel.city}, ${hotel.country}` : 'Hotel AI Platform';

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          w-60 bg-telivity-navy text-white flex flex-col h-screen fixed left-0 top-0 z-50
          transition-transform duration-200
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
        `}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-telivity-teal/20 border border-telivity-teal/30 flex items-center justify-center flex-shrink-0">
              <Building2 size={16} className="text-telivity-teal" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-semibold tracking-wide truncate">{brandName}</h1>
              <p className="text-[11px] text-white/60 truncate">{tagline}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1 rounded hover:bg-white/10 flex-shrink-0"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3" role="navigation" aria-label="Main navigation">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title} className="mb-2">
              <p className="px-5 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-white/40">
                {section.title}
              </p>
              {section.items.map(({ to, icon: Icon, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-5 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-telivity-teal/15 text-telivity-teal border-r-2 border-telivity-teal'
                        : 'text-white/75 hover:text-white hover:bg-white/5'
                    }`
                  }
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="px-5 py-3.5 border-t border-white/10 flex items-center justify-between text-[11px] text-white/50">
          <span>HAIP PMS v1.0</span>
          <span className="inline-flex items-center gap-1 text-telivity-teal">
            <span className="w-1.5 h-1.5 rounded-full bg-telivity-teal animate-pulse" />
            .NET API
          </span>
        </div>
      </aside>
    </>
  );
}
