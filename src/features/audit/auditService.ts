import api from "../../lib/api";
import type { AuditAction, AuditLogEntry, AuditTargetType } from "../../types/audit";
import type { PaginatedResult, Pagination } from "../../types/pagination";

interface AuditListResponse {
  success: boolean;
  data: AuditLogEntry[];
  pagination: Pagination;
}

export interface AuditQuery {
  page: number;
  limit: number;
  action?: AuditAction;
  targetType?: AuditTargetType;
  targetId?: string;
  from?: string; // ISO 8601, inclusivo
  to?: string; // ISO 8601, exclusivo
}

export async function getAuditLogs(query: AuditQuery): Promise<PaginatedResult<AuditLogEntry>> {
  const params: Record<string, string | number> = {};

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params[key] = value;
  }

  const response = await api.get<AuditListResponse>("/audit-logs", { params });

  return { data: response.data.data, pagination: response.data.pagination };
}
