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
  // Nombres que agrega la API en el listado y el detalle.
  created_by_name?: string | null;
  assigned_to_name?: string | null;
}

export interface IncidentHistoryEntry {
  id: string;
  incident_id: string;
  changed_by: string;
  changed_by_name: string;
  old_status: IncidentStatus | null;
  new_status: IncidentStatus;
  changed_at: string;
}

export interface IncidentComment {
  id: string;
  incident_id: string;
  author_id: string;
  author_name: string;
  author_role: "admin" | "technician" | "user";
  body: string;
  created_at: string;
}
