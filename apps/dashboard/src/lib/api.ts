import axios from 'axios';
import type { DecodedUser } from '../types/hms';

declare module 'axios' {
  export interface AxiosRequestConfig {
    skipErrorToast?: boolean;
    isSilentPoll?: boolean;
  }
}

export const TOKEN_STORAGE_KEY = 'haip.hms.jwt';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string) {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // ignore storage quota errors
  }
  api.defaults.headers.common.Authorization = `Bearer ${token}`;
}

export function clearStoredToken() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
  delete api.defaults.headers.common.Authorization;
}

/** Decode claims emitted by AuthController.Login (.NET ClaimTypes + TenantId). */
export function decodeJwtUser(token: string): DecodedUser | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join(''),
    );
    const payload = JSON.parse(json) as Record<string, unknown>;
    const exp = typeof payload.exp === 'number' ? payload.exp : undefined;
    if (exp && Date.now() >= exp * 1000) return null;

    const userId = String(
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ??
        payload.nameid ??
        payload.sub ??
        '',
    );
    const name = String(
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ??
        payload.unique_name ??
        payload.name ??
        'Staff Member',
    );
    const email = String(
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ??
        payload.email ??
        '',
    );
    const tenantRaw = payload.TenantId ?? payload.tenantId;
    const tenantId =
      tenantRaw !== undefined && tenantRaw !== null && !Number.isNaN(Number(tenantRaw))
        ? Number(tenantRaw)
        : null;

    return { userId, name, email, tenantId, exp };
  } catch {
    return null;
  }
}

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** Extract clear human-readable messages from ASP.NET Core Controller/Identity/Validation responses. */
export function extractApiErrorMessage(err: unknown, fallback = 'Request failed'): string {
  if (!err || typeof err !== 'object') return fallback;
  const axiosErr = err as {
    message?: string;
    response?: {
      status?: number;
      statusText?: string;
      data?:
        | string
        | {
            message?: string;
            title?: string;
            errors?: string[] | Record<string, string[]>;
          };
    };
  };

  if (axiosErr.response?.status === 403) {
    return 'Permission denied: Owner or Manager role required for this action.';
  }

  const data = axiosErr.response?.data;
  if (typeof data === 'string' && data.trim()) {
    if (data.includes('MySqlException')) {
      return 'Database connection error in backend API (ensure MySQL80 service is running).';
    }
    return data.split('\n')[0].trim();
  }
  if (data && typeof data === 'object') {
    if (typeof data.message === 'string' && data.message.trim()) {
      return data.message;
    }
    if (Array.isArray(data.errors) && data.errors.length > 0) {
      return data.errors.join(' · ');
    }
    if (data.errors && typeof data.errors === 'object') {
      const msgs = Object.values(data.errors).flat().filter(Boolean);
      if (msgs.length > 0) return msgs.join(' · ');
    }
    if (typeof data.title === 'string' && data.title.trim()) {
      return data.title;
    }
  }

  if (axiosErr.response?.statusText) return axiosErr.response.statusText;
  if (axiosErr.message) return axiosErr.message;
  return fallback;
}

/** Legacy compatibility export used by some tests */
export function setPropertyId(_propertyId: string | null) {
  // Single-hotel tenant scope comes from the JWT TenantId claim.
}
