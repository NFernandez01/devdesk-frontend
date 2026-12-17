import { useEffect, useState } from "react";
import axios from "axios";

import i18n from "../../i18n";
import { getApiErrorMessage } from "../../lib/errors";
import { useAuth } from "../auth/useAuth";
import { listIncidents, type IncidentQuery } from "./incidentService";
import type { Incident } from "../../types/incident";
import type { Pagination } from "../../types/pagination";

interface LoadedPage {
  key: string;
  incidents: Incident[];
  pagination: Pagination | null;
  error: string | null;
}

/**
 * Pide a la API una página de incidentes cada vez que cambian los filtros.
 * Si los filtros cambian antes de que llegue la respuesta anterior, esa
 * respuesta se descarta para no mostrar resultados viejos.
 */
export function useIncidentList(query: IncidentQuery) {
  const { user } = useAuth();
  const role = user?.role;

  // Clave estable de los filtros: el efecto corre solo si cambió alguno.
  const queryKey = JSON.stringify(query);

  const [loaded, setLoaded] = useState<LoadedPage | null>(null);

  useEffect(() => {
    if (!role) return;

    let cancelled = false;

    listIncidents(role, JSON.parse(queryKey) as IncidentQuery)
      .then((result) => {
        if (!cancelled) {
          setLoaded({ key: queryKey, incidents: result.data, pagination: result.pagination, error: null });
        }
      })
      .catch((requestError: unknown) => {
        if (cancelled) return;

        const message = axios.isAxiosError(requestError)
          ? getApiErrorMessage(requestError, i18n.t("incident.listLoadError"))
          : i18n.t("common.unexpectedError");

        setLoaded((previous) => ({
          key: queryKey,
          incidents: previous?.incidents ?? [],
          pagination: previous?.pagination ?? null,
          error: message,
        }));
      });

    return () => {
      cancelled = true;
    };
  }, [role, queryKey]);

  // Está cargando mientras la última respuesta no corresponde a los filtros
  // actuales. Mientras tanto se siguen mostrando los datos anteriores.
  const isLoading = loaded?.key !== queryKey;

  return {
    incidents: loaded?.incidents ?? [],
    pagination: loaded?.pagination ?? null,
    isLoading,
    error: isLoading ? null : loaded?.error ?? null,
  };
}
