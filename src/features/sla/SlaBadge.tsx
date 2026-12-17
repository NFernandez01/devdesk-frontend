import { AlarmClock, CheckCircle2, Clock, TimerOff } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { Incident, SlaState } from "../../types/incident";
import { formatDuration, slaStateStyles } from "./slaLabels";

interface SlaBadgeProps {
  incident: Incident;
  now: number;
}

/**
 * Estado del SLA de un incidente en una etiqueta: cuánto falta para el
 * próximo vencimiento, cuánto hace que venció, o si se cumplió.
 */
export default function SlaBadge({ incident, now }: SlaBadgeProps) {
  const { t } = useTranslation();
  const sla = incident.sla;

  if (!sla) return null;

  let state: SlaState = sla.state;
  let text: string;

  if (sla.next_due_at) {
    const diff = new Date(sla.next_due_at).getTime() - now;

    // Estado del objetivo pendiente que vence primero (no el peor de los
    // dos: uno ya cumplido tarde no cambia lo que falta para el otro).
    const next = [sla.first_response, sla.resolution].find(
      (target) => !target.completed_at && target.due_at === sla.next_due_at,
    );

    // El estado viene de la API, pero el tiempo sigue corriendo en pantalla.
    if (diff < 0) {
      state = "breached";
      text = t("sla.badge.overdue", { duration: formatDuration(diff) });
    } else {
      state = next?.state === "at_risk" ? "at_risk" : "on_track";
      text = t("sla.badge.dueIn", { duration: formatDuration(diff) });
    }
  } else {
    text = sla.state === "met" ? t("sla.badge.met") : t("sla.badge.missed");
  }

  const Icon = state === "breached" ? TimerOff : state === "at_risk" ? AlarmClock : state === "met" ? CheckCircle2 : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${slaStateStyles[state]}`}
    >
      <Icon size={13} aria-hidden="true" />
      <span className="sr-only">{t("sla.badge.sr")}</span>
      {text}
    </span>
  );
}
