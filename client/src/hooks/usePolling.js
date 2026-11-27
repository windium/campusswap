import { useEffect } from 'react';

// Calls `callback` now and then every `intervalMs` while `enabled` is true.
// Pass a stable callback (useCallback): when it changes, polling restarts with the new one.
// The interval is cleared when the component unmounts or `enabled` turns false.
export function usePolling(callback, intervalMs, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    callback();
    const id = setInterval(callback, intervalMs);
    return () => clearInterval(id);
  }, [callback, intervalMs, enabled]);
}
