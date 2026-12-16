export type AuditAction =
  | "user.create"
  | "user.role_change"
  | "user.status_change"
  | "incident.status_change"
  | "incident.priority_change"
  | "incident.assign"
  | "sla.policy_update";

export type AuditTargetType = "user" | "incident" | "sla_policy";

export interface AuditLogEntry {
  id: string;
  actor_id: string;
  actor_name: string;
  action: AuditAction;
  target_type: AuditTargetType;
  target_id: string;
  target_label: string | null;
  details: Record<string, unknown>;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}
