export type IncidentStatus =
  | "open"
  | "in_progress"
  | "resolved"
  | "closed";

export type IncidentPriority =
  | "low"
  | "medium"
  | "high"
  | "critical";

export interface Incident {
  id: string;
  title: string;
  description: string;
  status: IncidentStatus;
  priority: IncidentPriority;
  created_by: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}
