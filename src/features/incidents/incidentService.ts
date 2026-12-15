import api from "../../lib/api";
import type {
  Incident,
  IncidentHistoryEntry,
  IncidentPriority,
  IncidentStatus,
} from "../../types/incident";
import type { PaginatedResult, Pagination } from "../../types/pagination";
import type { UserRole } from "../../types/user";

interface IncidentListResponse {
  success: boolean;
  data: Incident[];
  pagination: Pagination;
}

export type IncidentSort = "created_at" | "updated_at" | "priority";

export interface IncidentQuery {
  page: number;
  limit: number;
  status?: IncidentStatus;
  priority?: IncidentPriority;
  search?: string;
  assignedTo?: string;
  unassigned?: boolean;
  // ISO 8601: desde (inclusive) y hasta (exclusive).
  createdFrom?: string;
  createdTo?: string;
  sortBy?: IncidentSort;
  order?: "asc" | "desc";
}

// El técnico consulta sus incidentes asignados; el resto, el listado general
// (la API ya limita a un usuario común a los incidentes que creó).
function listPath(role: UserRole): string {
  return role === "technician" ? "/incidents/assigned" : "/incidents";
}

/**
 * Una página de incidentes, filtrada y ordenada por la API.
 */
export async function listIncidents(
  role: UserRole,
  query: IncidentQuery,
): Promise<PaginatedResult<Incident>> {
  const { unassigned, assignedTo, ...rest } = query;

  const params: Record<string, string | number> = { ...rest } as Record<string, string | number>;

  if (role !== "technician") {
    if (assignedTo) params.assignedTo = assignedTo;
    if (unassigned) params.unassigned = "true";
  }

  // No mandar parámetros vacíos.
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") delete params[key];
  }

  const response = await api.get<IncidentListResponse>(listPath(role), { params });

  return {
    data: response.data.data,
    pagination: response.data.pagination,
  };
}

const ALL_INCIDENTS_PAGE_SIZE = 100;

/**
 * Todos los incidentes visibles para el usuario, página por página.
 * Solo lo usa el dashboard para calcular sus números; la etapa de
 * estadísticas lo va a reemplazar por un endpoint que cuente en la base.
 */
export async function getIncidents(role: UserRole): Promise<Incident[]> {
  const first = await listIncidents(role, { page: 1, limit: ALL_INCIDENTS_PAGE_SIZE });

  if (first.pagination.totalPages <= 1) {
    return first.data;
  }

  const rest = await Promise.all(
    Array.from({ length: first.pagination.totalPages - 1 }, (_, index) =>
      listIncidents(role, { page: index + 2, limit: ALL_INCIDENTS_PAGE_SIZE }),
    ),
  );

  return [...first.data, ...rest.flatMap((page) => page.data)];
}

interface IncidentResponse {
  success: boolean;
  data: Incident;
}

interface IncidentHistoryResponse {
  success: boolean;
  data: IncidentHistoryEntry[];
}

export interface CreateIncidentData {
  title: string;
  description: string;
  priority: IncidentPriority;
}

export async function getIncident(id: string): Promise<Incident> {
  const response = await api.get<IncidentResponse>(`/incidents/${encodeURIComponent(id)}`);

  return response.data.data;
}

export async function getIncidentHistory(id: string): Promise<IncidentHistoryEntry[]> {
  const response = await api.get<IncidentHistoryResponse>(
    `/incidents/${encodeURIComponent(id)}/history`,
  );

  return response.data.data;
}

export async function createIncident(data: CreateIncidentData): Promise<Incident> {
  const response = await api.post<IncidentResponse>("/incidents", data);

  return response.data.data;
}

export async function updateIncidentStatus(id: string, status: IncidentStatus): Promise<Incident> {
  const response = await api.patch<IncidentResponse>(
    `/incidents/${encodeURIComponent(id)}/status`,
    { status },
  );

  return response.data.data;
}

export async function updateIncidentPriority(id: string, priority: IncidentPriority): Promise<Incident> {
  const response = await api.patch<IncidentResponse>(
    `/incidents/${encodeURIComponent(id)}/priority`,
    { priority },
  );

  return response.data.data;
}

export async function assignIncident(id: string, technicianId: string): Promise<Incident> {
  const response = await api.patch<IncidentResponse>(
    `/incidents/${encodeURIComponent(id)}/assign`,
    { technicianId },
  );

  return response.data.data;
}
