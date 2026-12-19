import { useCallback, useEffect, useState } from 'react';
import { ManifestUser } from '../types/game';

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
      if (!res.ok) {
        setUser(null);
        return;
      }
      const data = await res.json();
      if (data && data.id) {
        setUser(data);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
      if (!isDev) {
        setError('Unable to verify Manifest session right now.');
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
