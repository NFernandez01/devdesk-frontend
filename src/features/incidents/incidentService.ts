import api from "../../lib/api";
import type { Incident } from "../../types/incident";
import type { UserRole } from "../../types/user";

interface IncidentListResponse {
  success: boolean;
  data: Incident[];
}

export async function getIncidents(
  role: UserRole,
): Promise<Incident[]> {
  const isTechnician = role === "technician";

  const endpoint = isTechnician
    ? "/incidents/assigned"
    : "/incidents";

  const response = await api.get<IncidentListResponse>(endpoint, {
    params: isTechnician
      ? undefined
      : {
          page: 1,
          limit: 100,
        },
  });

  return response.data.data;
}
