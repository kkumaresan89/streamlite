import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { AuthResponse, Profile, User } from './types';

const STORAGE_KEY = 'streamlite.session';

interface StoredSession {
  token: string;
  user: User;
  profiles: Profile[];
  activeProfileId: string | null;
}

interface SessionContextValue {
  token: string | null;
  user: User | null;
  profiles: Profile[];
  activeProfile: Profile | null;
  signIn(auth: AuthResponse): void;
  signOut(): void;
  setProfiles(profiles: Profile[]): void;
  selectProfile(profileId: string): void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

function load(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

function save(session: StoredSession | null): void {
  if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else localStorage.removeItem(STORAGE_KEY);
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(load);

  const update = useCallback((change: (current: StoredSession | null) => StoredSession | null) => {
    setSession((current) => {
      const next = change(current);
      save(next);
      return next;
    });
  }, []);

  const value = useMemo<SessionContextValue>(() => {
    const activeProfile = session?.profiles.find((p) => p.id === session.activeProfileId) ?? null;
    return {
      token: session?.token ?? null,
      user: session?.user ?? null,
      profiles: session?.profiles ?? [],
      activeProfile,
      signIn: (auth) =>
        update(() => ({ token: auth.token, user: auth.user, profiles: auth.profiles, activeProfileId: null })),
      signOut: () => update(() => null),
      setProfiles: (profiles) => update((current) => current && { ...current, profiles }),
      selectProfile: (profileId) => update((current) => current && { ...current, activeProfileId: profileId }),
    };
  }, [session, update]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside <SessionProvider>');
  return value;
}
