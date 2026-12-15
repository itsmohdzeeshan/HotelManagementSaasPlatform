import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  api,
  clearStoredToken,
  decodeJwtUser,
  extractApiErrorMessage,
  getStoredToken,
  setStoredToken,
} from '../lib/api';
import { authApi } from '../services/hmsApi';
import { useToast } from '../components/ui/Toast';
import type { DecodedUser, LoginDto, RegisterDto } from '../types/hms';

interface AuthContextType {
  user: DecodedUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (dto: LoginDto) => Promise<void>;
  registerAndLogin: (dto: RegisterDto) => Promise<void>;
  logout: () => void;
  // Compatibility helpers for legacy components
  roles: string[];
  permissions: string[];
  authEnabled: boolean;
  hasRole: (...roles: string[]) => boolean;
  hasPermission: (...permissions: string[]) => boolean;
  setPermissions: (permissions: string[]) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  login: async () => {},
  registerAndLogin: async () => {},
  logout: () => {},
  roles: [],
  permissions: [],
  authEnabled: true,
  hasRole: () => true,
  hasPermission: () => true,
  setPermissions: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DecodedUser | null>(() => {
    const token = getStoredToken();
    if (!token) return null;
    const decoded = decodeJwtUser(token);
    if (!decoded) {
      clearStoredToken();
      return null;
    }
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
    return decoded;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [permissions, setPermissions] = useState<string[]>([]);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const logout = useCallback(() => {
    clearStoredToken();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  // Periodically verify JWT expiration
  useEffect(() => {
    if (!user?.exp) return;
    const msUntilExpiry = user.exp * 1000 - Date.now();
    if (msUntilExpiry <= 0) {
      logout();
      toast('info', 'Your session has expired. Please sign in again.');
      return;
    }
    const timer = setTimeout(() => {
      logout();
      toast('info', 'Your session has expired. Please sign in again.');
    }, msUntilExpiry);
    return () => clearTimeout(timer);
  }, [user?.exp, logout, toast]);

  // Global Axios error & 401 handler
  useEffect(() => {
    const interceptor = api.interceptors.response.use(
      (response) => response,
      (error) => {
        const url: string = error?.config?.url ?? '';
        const isAuthCall =
          url.includes('/Auth/login') || url.includes('/Auth/register') || url.includes('/auth/');
        const status: number | undefined = error?.response?.status;

        if (status === 401 && !isAuthCall) {
          clearStoredToken();
          setUser(null);
          queryClient.clear();
          toast('error', 'Session expired or unauthorized. Please sign in.');
          return Promise.reject(error);
        }

        if (error?.config?.skipErrorToast || error?.config?.isSilentPoll) {
          return Promise.reject(error);
        }

        toast('error', extractApiErrorMessage(error));
        return Promise.reject(error);
      },
    );

    return () => {
      api.interceptors.response.eject(interceptor);
    };
  }, [queryClient, toast]);

  const login = useCallback(
    async (dto: LoginDto) => {
      setIsLoading(true);
      try {
        const res = await authApi.login(dto);
        setStoredToken(res.token);
        const decoded = decodeJwtUser(res.token) ?? {
          userId: res.userId,
          name: dto.email,
          email: dto.email,
          tenantId: res.tenantId,
        };
        setUser(decoded);
        queryClient.clear();
      } finally {
        setIsLoading(false);
      }
    },
    [queryClient],
  );

  const registerAndLogin = useCallback(
    async (dto: RegisterDto) => {
      setIsLoading(true);
      try {
        await authApi.register(dto);
        const res = await authApi.login({ email: dto.email, password: dto.password });
        setStoredToken(res.token);
        const decoded = decodeJwtUser(res.token) ?? {
          userId: res.userId,
          name: dto.fullName,
          email: dto.email,
          tenantId: res.tenantId,
        };
        setUser(decoded);
        queryClient.clear();
      } finally {
        setIsLoading(false);
      }
    },
    [queryClient],
  );

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      isAuthenticated: !!user,
      isLoading,
      login,
      registerAndLogin,
      logout,
      roles: [],
      permissions,
      authEnabled: true,
      hasRole: () => true,
      hasPermission: () => true,
      setPermissions,
    }),
    [user, isLoading, login, registerAndLogin, logout, permissions],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
