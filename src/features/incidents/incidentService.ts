import api from "../../lib/api";
import type { Incident } from "../../types/incident";
import type { UserRole } from "../../types/user";

interface IncidentListResponse {
  success: boolean;
  data: Incident[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

interface AssignedIncidentListResponse {
  success: boolean;
  total: number;
  data: Incident[];
}

const INCIDENTS_PAGE_SIZE = 100;

export async function getIncidents(
  role: UserRole,
): Promise<Incident[]> {
  if (role === "technician") {
    const response = await api.get<AssignedIncidentListResponse>(
      "/incidents/assigned",
    );

    return response.data.data;
  }

  const firstPage = await api.get<IncidentListResponse>("/incidents", {
    params: {
      page: 1,
      limit: INCIDENTS_PAGE_SIZE,
    },
  });

  const { data, pagination } = firstPage.data;

  if (pagination.totalPages <= 1) {
    return data;
  }

  const remainingPages = await Promise.all(
    Array.from(
      { length: pagination.totalPages - 1 },
      (_, index) =>
        api.get<IncidentListResponse>("/incidents", {
          params: {
            page: index + 2,
            limit: INCIDENTS_PAGE_SIZE,
          },
        }),
    ),
  );

  return [
    ...data,
    ...remainingPages.flatMap((response) => response.data.data),
  ];
}
