import { useEffect, useState } from "react";
import axios from "axios";

import { useAuth } from "../auth/useAuth";
import { getIncidents } from "./incidentService";
import type { Incident } from "../../types/incident";

export function useIncidents() {
  const { user } = useAuth();

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const role = user?.role;

  useEffect(() => {
    let cancelled = false;

    async function loadIncidents() {
      if (!role) {
        setIncidents([]);
        setError(null);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const data = await getIncidents(role);

        if (!cancelled) {
          setIncidents(data);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          const message = axios.isAxiosError(error)
            ? error.response?.data?.message ?? "Unable to load incidents."
            : "An unexpected error occurred.";

          setError(message);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadIncidents();

    return () => {
      cancelled = true;
    };
  }, [role]);

  return {
    incidents,
    isLoading,
    error,
  };
}
