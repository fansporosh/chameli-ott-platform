import { useEffect, useRef } from 'react';
import { useAuth } from './useAuth';

/**
 * While playing, reports this device as watching every minute. Admins see it as
 * "watching now". Calls onLimit when the account already plays on as many
 * devices as the site allows; the player must then stop.
 */
export function useWatchReport(playing: boolean, onLimit: () => void) {
  const { user, reportPresence } = useAuth();
  const userId = user?.id;
  const onLimitRef = useRef(onLimit);
  onLimitRef.current = onLimit;

  useEffect(() => {
    if (!playing || !userId) return;
    let active = true;
    const report = async () => {
      if ((await reportPresence(true)) === 'device_limit' && active) onLimitRef.current();
    };
    report();
    const timer = setInterval(report, 60_000);
    return () => {
      active = false;
      clearInterval(timer);
      // Frees the place for another device straight away
      reportPresence(false);
    };
  }, [playing, userId, reportPresence]);
}
