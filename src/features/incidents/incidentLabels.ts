import type { IncidentPriority, IncidentStatus } from "../../types/incident";

export const INCIDENT_STATUSES: IncidentStatus[] = ["open", "in_progress", "resolved", "closed"];
export const INCIDENT_PRIORITIES: IncidentPriority[] = ["critical", "high", "medium", "low"];

export const statusStyles: Record<IncidentStatus, string> = {
  open: "bg-blue-50 text-blue-700",
  in_progress: "bg-amber-50 text-amber-700",
  resolved: "bg-emerald-50 text-emerald-700",
  closed: "bg-slate-100 text-slate-600",
};

export const priorityStyles: Record<IncidentPriority, string> = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-blue-50 text-blue-700",
  high: "bg-orange-50 text-orange-700",
  critical: "bg-red-50 text-red-700",
};
