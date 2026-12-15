import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { SkeletonPage } from './components/ui/Skeleton';
import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const FrontDesk = lazy(() => import('./pages/FrontDesk'));
const Bookings = lazy(() => import('./pages/Bookings'));
const Guests = lazy(() => import('./pages/Guests'));
const Rooms = lazy(() => import('./pages/Rooms'));
const RoomTypes = lazy(() => import('./pages/RoomTypes'));
const Housekeeping = lazy(() => import('./pages/Housekeeping'));
const Payments = lazy(() => import('./pages/Payments'));
const Reports = lazy(() => import('./pages/Reports'));
const Staff = lazy(() => import('./pages/Staff'));
const Settings = lazy(() => import('./pages/Settings'));

export default function App() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/register" element={<AuthPage initialMode="register" />} />
        <Route path="/login" element={<AuthPage initialMode="login" />} />
        <Route path="*" element={<AuthPage initialMode="login" />} />
      </Routes>
    );
  }

  return (
    <AppLayout>
      <ErrorBoundary>
        <Suspense fallback={<SkeletonPage />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/front-desk" element={<FrontDesk />} />
            <Route path="/bookings/*" element={<Bookings />} />
            <Route path="/reservations/*" element={<Navigate to="/bookings" replace />} />
            <Route path="/guests/*" element={<Guests />} />
            <Route path="/rooms/types" element={<Navigate to="/room-types" replace />} />
            <Route path="/rooms/*" element={<Rooms />} />
            <Route path="/room-types/*" element={<RoomTypes />} />
            <Route path="/housekeeping/*" element={<Housekeeping />} />
            <Route path="/payments/*" element={<Payments />} />
            <Route path="/folios/*" element={<Navigate to="/payments" replace />} />
            <Route path="/reports/*" element={<Reports />} />
            <Route path="/staff/*" element={<Staff />} />
            <Route path="/settings/*" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </AppLayout>
  );
}
