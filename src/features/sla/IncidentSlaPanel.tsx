import { Gauge } from "lucide-react";

import { useNow } from "../../lib/useNow";
import type { IncidentSla, SlaState, SlaTarget } from "../../types/incident";
import { relativeDue, slaStateLabels, slaStateStyles, slaTargetLabels } from "./slaLabels";

const dateTime = new Intl.DateTimeFormat("en", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

function format(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateTime.format(date);
}

// Un objetivo pendiente que ya venció se muestra vencido aunque la página
// se haya cargado antes.
function liveState(target: SlaTarget, now: number): SlaState {
  if (!target.completed_at && new Date(target.due_at).getTime() < now) return "breached";
  return target.state;
}

function Target({ name, target, now }: { name: keyof typeof slaTargetLabels; target: SlaTarget; now: number }) {
  const state = liveState(target, now);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-700">{slaTargetLabels[name]}</p>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${slaStateStyles[state]}`}>
          {slaStateLabels[state]}
        </span>
      </div>
      <dl className="space-y-1 text-xs">
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">Due</dt>
          <dd className="text-right text-slate-700">
            {format(target.due_at)}
            {!target.completed_at && (
              <span className="text-slate-400"> · {relativeDue(target.due_at, now)}</span>
            )}
          </dd>
        </div>
        {target.completed_at && (
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Done</dt>
            <dd className="text-right text-slate-700">{format(target.completed_at)}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

/**
 * Objetivos de SLA del incidente: primera respuesta y resolución.
 */
export default function IncidentSlaPanel({ sla }: { sla: IncidentSla }) {
  const now = useNow();

  return (
    <section aria-labelledby="sla-heading" className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 id="sla-heading" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-500">
        <Gauge size={16} aria-hidden="true" />
        Service level
      </h2>

      <Target name="first_response" target={sla.first_response} now={now} />
      <div className="border-t border-slate-100" />
      <Target name="resolution" target={sla.resolution} now={now} />

      <p className="text-xs leading-5 text-slate-400">
        The first reply or status change from support counts as the first response. Due dates use calendar time.
      </p>
    </section>
  );
}
