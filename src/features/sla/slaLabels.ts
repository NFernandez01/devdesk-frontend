import type { IncidentQueue, SlaState } from "../../types/incident";

export const slaStateLabels: Record<SlaState, string> = {
  on_track: "On track",
  at_risk: "Due soon",
  breached: "Breached",
  met: "Met",
};

export const slaStateStyles: Record<SlaState, string> = {
  on_track: "bg-slate-100 text-slate-600",
  at_risk: "bg-amber-50 text-amber-700",
  breached: "bg-red-50 text-red-700",
  met: "bg-emerald-50 text-emerald-700",
};

export const slaTargetLabels = {
  first_response: "First response",
  resolution: "Resolution",
} as const;

export const queueLabels: Record<IncidentQueue, string> = {
  mine: "Assigned to me",
  unassigned: "Unassigned",
  critical: "Critical",
  pending: "Awaiting response",
  overdue: "Overdue",
  at_risk: "Due soon",
};

export const queueDescriptions: Record<IncidentQueue, string> = {
  mine: "Active incidents assigned to you.",
  unassigned: "Active incidents without a technician.",
  critical: "Active incidents with critical priority.",
  pending: "Active incidents nobody has answered yet.",
  overdue: "Active incidents past an SLA due date.",
  at_risk: "Active incidents in the last 25% of an SLA target.",
};

/**
 * Duración en texto corto: "45m", "3h 20m", "2d 4h".
 */
export function formatDuration(ms: number): string {
  const minutes = Math.max(0, Math.round(Math.abs(ms) / 60_000));

  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);

  if (hours < 48) {
    const rest = minutes % 60;
    return rest ? `${hours}h ${rest}m` : `${hours}h`;
  }

  const days = Math.floor(hours / 24);
  const restHours = hours % 24;

  return restHours ? `${days}d ${restHours}h` : `${days}d`;
}

/**
 * Minutos de una política en texto: "1 hour", "4 hours", "3 days".
 */
export function formatPolicyMinutes(minutes: number): string {
  if (minutes % 1440 === 0) {
    const days = minutes / 1440;
    return `${days} ${days === 1 ? "day" : "days"}`;
  }

  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  }

  return `${minutes} min`;
}

/**
 * "in 3h 20m" o "2h ago" respecto de ahora.
 */
export function relativeDue(dueAt: string, now: number): string {
  const diff = new Date(dueAt).getTime() - now;

  return diff >= 0 ? `in ${formatDuration(diff)}` : `${formatDuration(diff)} ago`;
}
