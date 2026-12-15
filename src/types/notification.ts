import type { IncidentStatus } from "./incident";

export type NotificationType = "incident.status_changed" | "incident.assigned";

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
  };
  read_at: string | null;
  created_at: string;
}
