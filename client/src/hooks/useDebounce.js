import { useEffect, useRef } from 'react';

export function useDebounce(callback, delay) {
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), [callback, delay]);

  return (value) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => callback(value), delay);
  };
}
