import { useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlarmClock, AlertTriangle, MessageSquareDashed, TimerOff, UserRound, UserX } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import PaginationControls from "../../components/ui/PaginationControls";
import { readLimit, readOption, readPage, withParams } from "../../lib/searchParams";
import { useAuth } from "../auth/useAuth";
import IncidentTable from "../incidents/IncidentTable";
import { useIncidentList } from "../incidents/useIncidentList";
import type { IncidentQuery } from "../incidents/incidentService";
import { queueDescriptions, queueLabels } from "../sla/slaLabels";
import type { IncidentQueue, QueueCounts } from "../../types/incident";
import { useQueueCounts } from "./useQueueCounts";

// El técnico trabaja lo que tiene asignado; el admin, todo (y los sin
// técnico, que solo él puede asignar).
const TECHNICIAN_QUEUES: IncidentQueue[] = ["mine", "overdue", "at_risk", "critical", "pending"];
const ADMIN_QUEUES: IncidentQueue[] = ["unassigned", "overdue", "at_risk", "critical", "pending"];

const ALL_QUEUES: IncidentQueue[] = ["mine", "unassigned", "critical", "pending", "overdue", "at_risk"];

const queueIcons: Record<IncidentQueue, LucideIcon> = {
  mine: UserRound,
  unassigned: UserX,
  critical: AlertTriangle,
  pending: MessageSquareDashed,
  overdue: TimerOff,
  at_risk: AlarmClock,
};

const countKey: Record<IncidentQueue, keyof QueueCounts> = {
  mine: "mine",
  unassigned: "unassigned",
  critical: "critical",
  pending: "pending",
  overdue: "overdue",
  at_risk: "atRisk",
};

const DEFAULTS = { page: 1, limit: 10 };

export default function QueuesPage() {
  const { user } = useAuth();
  const queues = user?.role === "technician" ? TECHNICIAN_QUEUES : ADMIN_QUEUES;

  const [params, setParams] = useSearchParams();
  const requested = readOption(params, "queue", ALL_QUEUES);
  const queue = requested && queues.includes(requested) ? requested : queues[0];
  const page = readPage(params);
  const limit = readLimit(params);

  const { counts, refresh } = useQueueCounts();

  function update(changes: Record<string, string | number | undefined>) {
    setParams(withParams(params, changes, { ...DEFAULTS, queue: queues[0] }), { replace: true });
  }

  // Las colas se ordenan por lo que vence primero.
  const query = useMemo<IncidentQuery>(
    () => ({ page, limit, queue, sortBy: "sla_due", order: "asc" }),
    [page, limit, queue],
  );

  const { incidents, pagination, isLoading, error } = useIncidentList(query);

  // Al cambiar de cola, los contadores se ponen al día.
  useEffect(() => {
    refresh();
  }, [queue, refresh]);

  useEffect(() => {
    if (!isLoading && pagination && pagination.totalPages > 0 && page > pagination.totalPages) {
      update({ page: pagination.totalPages });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination, page, isLoading]);

  const overdue = counts?.overdue ?? 0;
  const atRisk = counts?.atRisk ?? 0;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Work queues</h1>
        <p className="mt-1 text-sm text-slate-500">
          {user?.role === "technician"
            ? "Your assigned incidents, ordered by what is due first."
            : "Active incidents across the workspace, ordered by what is due first."}
        </p>
      </div>

      {(overdue > 0 || atRisk > 0) && (
        <div
          role="status"
          className={`flex flex-col gap-2 rounded-xl border p-4 text-sm sm:flex-row sm:items-center ${
            overdue > 0 ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          {overdue > 0 ? <TimerOff size={19} className="shrink-0" /> : <AlarmClock size={19} className="shrink-0" />}
          <p className="flex-1">
            {overdue > 0 && (
              <>
                <strong>{overdue}</strong> {overdue === 1 ? "incident is" : "incidents are"} past their SLA.
              </>
            )}
            {overdue > 0 && atRisk > 0 && " "}
            {atRisk > 0 && (
              <>
                <strong>{atRisk}</strong> {atRisk === 1 ? "is" : "are"} due soon.
              </>
            )}
          </p>
          {queue !== (overdue > 0 ? "overdue" : "at_risk") && (
            <button
              type="button"
              onClick={() => update({ queue: overdue > 0 ? "overdue" : "at_risk", page: undefined })}
              className="font-semibold underline underline-offset-2"
            >
              Review now
            </button>
          )}
        </div>
      )}

      <div role="tablist" aria-label="Work queues" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {queues.map((value) => {
          const Icon = queueIcons[value];
          const count = counts?.[countKey[value]];
          const selected = value === queue;
          const alarming = (value === "overdue" || value === "at_risk") && (count ?? 0) > 0;

          return (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="queue-panel"
              onClick={() => update({ queue: value, page: undefined })}
              className={`flex items-center gap-3 rounded-xl border p-4 text-left shadow-sm transition ${
                selected
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-300"
              }`}
            >
              <Icon
                size={20}
                aria-hidden="true"
                className={selected ? "text-white" : alarming ? (value === "overdue" ? "text-red-600" : "text-amber-600") : "text-slate-400"}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{queueLabels[value]}</span>
                <span className="block text-2xl font-bold tabular-nums">{count ?? "—"}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div id="queue-panel" role="tabpanel" aria-label={queueLabels[queue]}>
        <IncidentTable
          incidents={incidents}
          isLoading={isLoading}
          error={error}
          title={queueLabels[queue]}
          description={queueDescriptions[queue]}
          showViewAll={false}
          emptyMessage="Nothing in this queue. Nice work."
          footer={
            pagination && (
              <PaginationControls
                pagination={pagination}
                itemLabel="incidents"
                disabled={isLoading}
                onPageChange={(next) => update({ page: next })}
                onLimitChange={(next) => update({ limit: next })}
              />
            )
          }
        />
      </div>

      {user?.role === "admin" && (
        <p className="text-sm text-slate-500">
          Targets per priority are set in{" "}
          <Link to="/sla" className="font-medium text-blue-600 hover:text-blue-700">
            SLA policies
          </Link>
          .
        </p>
      )}
    </section>
  );
}
