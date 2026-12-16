import { useCallback, useEffect, useState } from "react";

import { useAuth } from "../auth/useAuth";
import { getQueueCounts } from "../incidents/incidentService";
import type { QueueCounts } from "../../types/incident";

// Cada cuánto se refrescan los contadores con la pestaña visible.
const POLL_INTERVAL_MS = 60_000;

/**
 * Contadores de las colas de trabajo. Solo para administradores y técnicos
 * (un usuario común no tiene colas): para el resto devuelve null.
 */
export function useQueueCounts() {
  const { user } = useAuth();
  const enabled = user?.role === "admin" || user?.role === "technician";

  const [counts, setCounts] = useState<QueueCounts | null>(null);

  const refresh = useCallback(() => {
    if (!enabled) return;

    getQueueCounts()
      .then(setCounts)
      .catch(() => {
        // Un fallo puntual no se muestra: se reintenta en el próximo ciclo.
      });
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

    const first = window.setTimeout(refresh, 0);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, POLL_INTERVAL_MS);

    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [enabled, refresh]);

  return { counts: enabled ? counts : null, refresh };
}
