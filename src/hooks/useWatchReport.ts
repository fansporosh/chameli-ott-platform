import { useEffect } from 'react';
import { useAuth } from './useAuth';

/** While playing, reports this device as watching every minute. Admins see it as "watching now". */
export function useWatchReport(playing: boolean) {
  const { user, reportPresence } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    if (!playing || !userId) return;
    reportPresence(true);
    const timer = setInterval(() => reportPresence(true), 60_000);
    return () => clearInterval(timer);
  }, [playing, userId, reportPresence]);
}
