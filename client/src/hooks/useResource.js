import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

// Ignore late responses when a filter, listing or profile changes.
export function useResource(path) {
  const [result, setResult] = useState({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    api.get(path, { signal })
      .then((data) => {
        if (!signal.aborted) setResult({ path, data });
      })
      .catch((err) => {
        if (!signal.aborted) setResult({ path, error: err.message });
      });
    return () => controller.abort();
  }, [path, attempt]);

  function retry() {
    setResult({});
    setAttempt((count) => count + 1);
  }

  return { ...(result.path === path ? result : {}), retry };
}
