import { useState, type ReactNode } from 'react';
import { AlertTriangle, LogOut, RefreshCw } from 'lucide-react';
import Sidebar from './Sidebar';
import Header from './Header';
import HotelSetupWizard from '../hotel/HotelSetupWizard';
import { useAuth } from '../../context/AuthContext';
import { useHotel } from '../../context/HotelContext';
import { SkeletonPage } from '../ui/Skeleton';

export default function AppLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { logout } = useAuth();
  const { isLoading, hotelNotFound, hotelInactive, error, refreshHotel } = useHotel();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-telivity-light-grey p-6 sm:p-10 max-w-6xl mx-auto">
        <SkeletonPage />
      </div>
    );
  }

  if (hotelNotFound) {
    return <HotelSetupWizard />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-telivity-light-grey flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-telivity-orange/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="text-telivity-orange" size={24} />
          </div>
          <h2 className="text-lg font-semibold text-telivity-navy">Unable to reach Hotel API</h2>
          <p className="text-sm text-telivity-slate mt-2">{error}</p>
          <p className="text-xs text-telivity-mid-grey mt-1">
            Ensure your .NET backend is running at http://localhost:5272.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              onClick={() => refreshHotel()}
              className="inline-flex items-center gap-2 bg-telivity-teal text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-telivity-light-teal"
            >
              <RefreshCw size={14} /> Retry
            </button>
            <button
              onClick={logout}
              className="inline-flex items-center gap-2 border border-gray-200 px-4 py-2 rounded-lg text-sm font-medium text-telivity-slate hover:bg-telivity-light-grey"
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hotelInactive) {
    return (
      <div className="min-h-screen bg-telivity-light-grey flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-telivity-orange/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="text-telivity-orange" size={24} />
          </div>
          <h2 className="text-lg font-semibold text-telivity-navy">Hotel Account Deactivated</h2>
          <p className="text-sm text-telivity-slate mt-2">
            This hotel property is currently marked inactive. Reactivate it in the backend database
            or sign in with an active tenant.
          </p>
          <button
            onClick={logout}
            className="mt-6 inline-flex items-center gap-2 bg-telivity-navy text-white px-5 py-2 rounded-lg text-sm font-semibold"
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-telivity-light-grey">
      <Sidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-h-screen flex-col lg:ml-60">
        <Header onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex flex-1 flex-col p-3 sm:p-5 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
