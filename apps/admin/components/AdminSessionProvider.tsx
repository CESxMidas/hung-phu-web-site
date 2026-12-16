'use client';

import { useRouter } from 'next/navigation';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthUser } from '@hungphu/shared';
import { ApiError, apiFetch } from '@/lib/api-client';

interface AdminSessionContextValue {
  user: AuthUser | null;
  loading: boolean;
  setUser: (user: AuthUser | null) => void;
  refreshUser: () => Promise<AuthUser | null>;
}

const AdminSessionContext = createContext<AdminSessionContextValue | null>(null);

export function AdminSessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const res = await apiFetch<{ user: AuthUser }>('/auth/me');
      setUser(res.user);
      return res.user;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setUser(null);
        router.replace('/login');
        return null;
      }
      setUser(null);
      router.replace('/login');
      return null;
    }
  }, [router]);

  useEffect(() => {
    let active = true;

    async function loadSession(): Promise<void> {
      try {
        const res = await apiFetch<{ user: AuthUser }>('/auth/me');
        if (active) {
          setUser(res.user);
        }
      } catch {
        if (active) {
          setUser(null);
          router.replace('/login');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadSession();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <AdminSessionContext.Provider value={{ user, loading, setUser, refreshUser }}>
      {children}
    </AdminSessionContext.Provider>
  );
}

export function useAdminSessionState(): AdminSessionContextValue {
  const ctx = useContext(AdminSessionContext);
  if (!ctx) {
    throw new Error('useAdminSessionState must be used inside AdminSessionProvider');
  }
  return ctx;
}

export function useAdminSession(): {
  user: AuthUser;
  setUser: (user: AuthUser) => void;
  refreshUser: () => Promise<AuthUser | null>;
} {
  const ctx = useAdminSessionState();
  if (!ctx.user) {
    throw new Error('useAdminSession must be used inside an authenticated (protected) route');
  }
  return {
    user: ctx.user,
    setUser: (nextUser) => ctx.setUser(nextUser),
    refreshUser: ctx.refreshUser,
  };
}
