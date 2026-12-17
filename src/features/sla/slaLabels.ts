import type { TFunction } from "i18next";

import type { SlaState } from "../../types/incident";

export const slaStateStyles: Record<SlaState, string> = {
  on_track: "bg-slate-100 text-slate-600",
  at_risk: "bg-amber-50 text-amber-700",
  breached: "bg-red-50 text-red-700",
  met: "bg-emerald-50 text-emerald-700",
};

export type SlaTargetName = "first_response" | "resolution";

/**
 * Duración en texto corto: "45m", "3h 20m", "2d 4h". Las abreviaturas
 * sirven igual en español y en inglés.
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
 * Minutos de una política en texto: "1 hour", "4 hours", "3 days"
 * ("1 hora", "4 horas", "3 días").
 */
export function formatPolicyMinutes(minutes: number, t: TFunction): string {
  if (minutes % 1440 === 0) return t("sla.duration.days", { count: minutes / 1440 });
  if (minutes % 60 === 0) return t("sla.duration.hours", { count: minutes / 60 });

  return t("sla.duration.minutes", { count: minutes });
}

/**
 * "in 3h 20m" o "2h ago" ("en 3h 20m", "hace 2h") respecto de ahora.
 */
export function relativeDue(dueAt: string, now: number, t: TFunction): string {
  const diff = new Date(dueAt).getTime() - now;
  const duration = formatDuration(diff);

  return diff >= 0 ? t("sla.duration.in", { duration }) : t("sla.duration.ago", { duration });
}
