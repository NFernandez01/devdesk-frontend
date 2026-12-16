import api from "../../lib/api";
import type {
  Incident,
  IncidentComment,
  IncidentHistoryEntry,
  IncidentPriority,
  IncidentQueue,
  IncidentStatus,
  QueueCounts,
  SlaPolicy,
} from "../../types/incident";
import type { PaginatedResult, Pagination } from "../../types/pagination";
import type { IncidentStats, StatsPeriod } from "../../types/stats";
import type { UserRole } from "../../types/user";

interface IncidentListResponse {
  success: boolean;
  data: Incident[];
  pagination: Pagination;
}

// sla_due: próximo vencimiento pendiente del SLA (resueltos al final).
export type IncidentSort = "created_at" | "updated_at" | "priority" | "sla_due";

export interface IncidentQuery {
  page: number;
  limit: number;
  status?: IncidentStatus;
  priority?: IncidentPriority;
  search?: string;
  assignedTo?: string;
  unassigned?: boolean;
  queue?: IncidentQueue;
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

interface IncidentStatsResponse {
  success: boolean;
  data: IncidentStats;
}

/**
 * Estadísticas del dashboard, calculadas por la API dentro del alcance del
 * usuario. Los días se cuentan en la zona horaria del navegador.
 */
export async function getIncidentStats(days: StatsPeriod): Promise<IncidentStats> {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const response = await api.get<IncidentStatsResponse>("/incidents/stats", {
    params: { days, ...(tz ? { tz } : {}) },
  });

  return response.data.data;
}

interface IncidentResponse {
  success: boolean;
  data: Incident;
}

/**
 * Cuántos incidentes hay en cada cola (admin: todos; técnico: los suyos).
 */
export async function getQueueCounts(): Promise<QueueCounts> {
  const response = await api.get<{ success: boolean; data: QueueCounts }>("/incidents/queues");

  return response.data.data;
}

export async function getSlaPolicies(): Promise<SlaPolicy[]> {
  const response = await api.get<{ success: boolean; data: SlaPolicy[] }>("/sla/policies");

  return response.data.data;
}

export async function updateSlaPolicy(
  priority: IncidentPriority,
  times: { firstResponseMinutes: number; resolutionMinutes: number },
): Promise<SlaPolicy> {
  const response = await api.patch<{ success: boolean; data: SlaPolicy }>(
    `/sla/policies/${encodeURIComponent(priority)}`,
    times,
  );

  return response.data.data;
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

interface IncidentCommentsResponse {
  success: boolean;
  data: IncidentComment[];
}

interface IncidentCommentResponse {
  success: boolean;
  data: IncidentComment;
}

export async function getIncidentComments(id: string): Promise<IncidentComment[]> {
  const response = await api.get<IncidentCommentsResponse>(
    `/incidents/${encodeURIComponent(id)}/comments`,
  );

  return response.data.data;
}

export async function addIncidentComment(id: string, body: string): Promise<IncidentComment> {
  const response = await api.post<IncidentCommentResponse>(
    `/incidents/${encodeURIComponent(id)}/comments`,
    { body },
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
