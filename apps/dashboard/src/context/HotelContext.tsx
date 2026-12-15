import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { hotelsApi } from '../services/hmsApi';
import { useAuth } from './AuthContext';
import type { HotelDto } from '../types/hms';

export const CURRENCY_OPTIONS = [
  { code: 'INR', label: 'INR (₹) — Indian Rupee' },
  { code: 'USD', label: 'USD ($) — US Dollar' },
  { code: 'EUR', label: 'EUR (€) — Euro' },
  { code: 'GBP', label: 'GBP (£) — British Pound' },
  { code: 'AED', label: 'AED — UAE Dirham' },
  { code: 'SGD', label: 'SGD ($) — Singapore Dollar' },
] as const;

interface HotelContextValue {
  hotel: HotelDto | null;
  isLoading: boolean;
  hotelNotFound: boolean;
  hotelInactive: boolean;
  error: string | null;
  currencyCode: string;
  setCurrencyCode: (code: string) => void;
  formatMoney: (amount: number | string | null | undefined) => string;
  refreshHotel: () => Promise<void>;
}

const HotelContext = createContext<HotelContextValue>({
  hotel: null,
  isLoading: false,
  hotelNotFound: false,
  hotelInactive: false,
  error: null,
  currencyCode: 'INR',
  setCurrencyCode: () => {},
  formatMoney: () => '—',
  refreshHotel: async () => {},
});

export function useHotel() {
  return useContext(HotelContext);
}

export function HotelProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const storageKey = `haip.hms.currency.${user?.tenantId ?? 'default'}`;

  const [currencyCode, setCurrencyState] = useState<string>(() => {
    try {
      return localStorage.getItem(storageKey) || 'INR';
    } catch {
      return 'INR';
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setCurrencyState(saved);
    } catch {
      // ignore
    }
  }, [storageKey]);

  const setCurrencyCode = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase() || 'INR';
      setCurrencyState(normalized);
      try {
        localStorage.setItem(storageKey, normalized);
      } catch {
        // ignore
      }
    },
    [storageKey],
  );

  const {
    data: hotel = null,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['my-hotel', user?.tenantId],
    queryFn: () => hotelsApi.getMyHotel(),
    enabled: isAuthenticated,
    retry: (failureCount, err: unknown) => {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 404 || status === 401) return false;
      return failureCount < 1;
    },
  });

  const errorStatus = (queryError as { response?: { status?: number } } | null)?.response?.status;
  const hotelNotFound = isAuthenticated && !isLoading && errorStatus === 404;
  const hotelInactive = Boolean(hotel && hotel.isActive === false);
  const error =
    queryError && errorStatus !== 404
      ? ((queryError as { message?: string })?.message ?? 'Failed to load hotel')
      : null;

  const refreshHotel = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['my-hotel'] });
    await refetch();
  }, [queryClient, refetch]);

  const formatMoney = useCallback(
    (amount: number | string | null | undefined): string => {
      if (amount === null || amount === undefined || amount === '') return '—';
      const numeric = typeof amount === 'string' ? Number(amount) : amount;
      if (!Number.isFinite(numeric)) return '—';
      try {
        return new Intl.NumberFormat(currencyCode === 'INR' ? 'en-IN' : undefined, {
          style: 'currency',
          currency: currencyCode,
          maximumFractionDigits: 2,
        }).format(numeric);
      } catch {
        return `${currencyCode} ${numeric.toLocaleString()}`;
      }
    },
    [currencyCode],
  );

  const value = useMemo<HotelContextValue>(
    () => ({
      hotel,
      isLoading,
      hotelNotFound,
      hotelInactive,
      error,
      currencyCode,
      setCurrencyCode,
      formatMoney,
      refreshHotel,
    }),
    [hotel, isLoading, hotelNotFound, hotelInactive, error, currencyCode, setCurrencyCode, formatMoney, refreshHotel],
  );

  return <HotelContext.Provider value={value}>{children}</HotelContext.Provider>;
}
