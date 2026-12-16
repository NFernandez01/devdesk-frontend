import type { IncidentStatus } from "./incident";

export type NotificationType =
  | "incident.status_changed"
  | "incident.assigned"
  | "incident.commented"
  | "incident.sla_warning"
  | "incident.sla_breached";

export interface AppNotification {
  id: string;
  type: NotificationType;
  incident_id: string;
  incident_title: string | null;
  actor_name: string;
  data: {
    from?: IncidentStatus;
    to?: IncidentStatus;
    technicianId?: string;
    technicianName?: string | null;
    previousTechnicianId?: string | null;
    commentId?: string;
    excerpt?: string;
    // Avisos de SLA: qué objetivo y cuándo vence.
    target?: "first_response" | "resolution";
    dueAt?: string;
  };
  read_at: string | null;
  created_at: string;
}
