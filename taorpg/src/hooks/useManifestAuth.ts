import { useCallback, useEffect, useState } from 'react';
import { ManifestUser } from '../types/game';

const CACHED_USER_KEY = 'taorpg_cached_manifest_user_v1';

function readCachedUser(): ManifestUser | null {
  try {
    const raw = localStorage.getItem(CACHED_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ManifestUser>;
    if (parsed && parsed.id) {
      return {
        id: parsed.id,
        username: parsed.username,
        email: parsed.email
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function writeCachedUser(user: ManifestUser | null) {
  try {
    if (!user) {
      localStorage.removeItem(CACHED_USER_KEY);
    } else if (!user.isLocalPreview) {
      localStorage.setItem(
        CACHED_USER_KEY,
        JSON.stringify({ id: user.id, username: user.username, email: user.email })
      );
    }
  } catch {
    // Ignore storage write errors
  }
}

interface AuthState {
  loading: boolean;
  user: ManifestUser | null;
  error: string | null;
  allowLocalPreview: boolean;
  enterLocalPreview: () => void;
  refresh: () => void;
}

export function useManifestAuth(): AuthState {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<ManifestUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isDev = import.meta.env.DEV;

  const checkSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/user', { credentials: 'include' });
      if (res.status === 401 || res.status === 403) {
        writeCachedUser(null);
        setUser(null);
        return;
      }
      if (!res.ok) {
        const cached = readCachedUser();
        if (cached) {
          setUser({ ...cached, isOfflineSession: true });
        } else {
          setUser(null);
        }
        return;
      }
      const data = await res.json();
      if (data && data.id) {
        const verified: ManifestUser = {
          id: data.id,
          username: data.username,
          email: data.email
        };
        writeCachedUser(verified);
        setUser(verified);
      } else {
        writeCachedUser(null);
        setUser(null);
      }
    } catch {
      const cached = readCachedUser();
      if (cached) {
        setUser({ ...cached, isOfflineSession: true });
      } else {
        setUser(null);
        if (!isDev) {
          setError('Unable to verify Manifest session right now.');
        }
      }
    } finally {
      setLoading(false);
    }
  }, [isDev]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const enterLocalPreview = useCallback(() => {
    if (!import.meta.env.DEV) return;
    setUser({
      id: 'local_dev_preview',
      username: 'Local Dev Cultivator',
      email: 'dev@localhost',
      isLocalPreview: true
    });
  }, []);

  return {
    loading,
    user,
    error,
    allowLocalPreview: isDev,
    enterLocalPreview,
    refresh: checkSession
  };
}
