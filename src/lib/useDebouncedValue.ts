import { useEffect, useState } from "react";

/**
 * Devuelve el valor recién después de que deja de cambiar durante `delay`
 * milisegundos. Sirve para no pedirle datos a la API en cada tecla.
 */
export function useDebouncedValue<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);

    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
