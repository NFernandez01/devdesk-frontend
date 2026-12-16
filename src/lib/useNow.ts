import { useEffect, useState } from "react";

/**
 * La hora actual (en ms), actualizada cada "intervalMs". Sirve para que los
 * tiempos relativos ("vence en 20m") avancen solos.
 */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);

    return () => window.clearInterval(timer);
  }, [intervalMs]);

  return now;
}
