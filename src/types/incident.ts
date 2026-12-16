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
  // SLA: vencimientos y cuándo se cumplió cada objetivo.
  first_response_due_at?: string;
  resolution_due_at?: string;
  first_responded_at?: string | null;
  resolved_at?: string | null;
  sla?: IncidentSla;
}

// on_track: pendiente con margen; at_risk: pendiente, en el último 25 % del
// plazo; breached: vencido o cumplido tarde; met: cumplido a tiempo.
export type SlaState = "on_track" | "at_risk" | "breached" | "met";

export interface SlaTarget {
  due_at: string;
  completed_at: string | null;
  state: SlaState;
}

export interface IncidentSla {
  state: SlaState;
  overdue: boolean;
  next_due_at: string | null;
  first_response: SlaTarget;
  resolution: SlaTarget;
}

export interface SlaPolicy {
  id: string;
  priority: IncidentPriority;
  first_response_minutes: number;
  resolution_minutes: number;
  updated_at: string;
}

export type IncidentQueue = "mine" | "unassigned" | "critical" | "pending" | "overdue" | "at_risk";

export interface QueueCounts {
  mine: number;
  unassigned: number;
  critical: number;
  pending: number;
  overdue: number;
  atRisk: number;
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
