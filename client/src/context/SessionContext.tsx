import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import { apiFetch } from '../api/http';
import { demoUserSchema, type DemoUser } from '../schemas/vendor';

const STORAGE_KEY = 'newco_demo_user_id';

interface SessionContextValue {
  user: DemoUser | null;
  users: DemoUser[];
  isLoadingUsers: boolean;
  setUserId: (id: string | null) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [userId, setRawUserId] = useState<string | null>(
    () => localStorage.getItem(STORAGE_KEY) || null,
  );

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['demo-users'],
    queryFn: async () => {
      const raw = await apiFetch<unknown[]>('/auth/demo-users');
      return demoUserSchema.array().parse(raw);
    },
  });

  const setUserId = useCallback(
    (nextId: string | null) => {
      if (nextId) {
        localStorage.setItem(STORAGE_KEY, nextId);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
      setRawUserId(nextId);
      void queryClient.invalidateQueries({ queryKey: ['vendors'] });
    },
    [queryClient],
  );

  const user = users.find((u) => u.id === userId) ?? null;

  return (
    <SessionContext.Provider
      value={{ user, users, isLoadingUsers: isLoading, setUserId }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used within SessionProvider');
  }
  return ctx;
}
