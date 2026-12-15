import { lazy, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  LoaderCircle,
  Ticket,
  Timer,
  UserX,
} from "lucide-react";

import StatCard from "../../components/ui/StatCard";
import { getApiErrorMessage } from "../../lib/errors";
import { useAuth } from "../auth/useAuth";
import IncidentTable from "../incidents/IncidentTable";
import { getIncidentStats } from "../incidents/incidentService";
import { INCIDENT_PRIORITIES, priorityLabels } from "../incidents/incidentLabels";
import { useIncidentList } from "../incidents/useIncidentList";
import type { IncidentQuery } from "../incidents/incidentService";
import type { IncidentStats, StatsPeriod } from "../../types/stats";

const IncidentChart = lazy(() => import("./IncidentChart"));

const PERIODS: StatsPeriod[] = [7, 30, 90];

interface LoadedStats {
  days: StatsPeriod;
  stats: IncidentStats | null;
  error: string | null;
}

function readPeriod(params: URLSearchParams): StatsPeriod {
  const value = Number(params.get("days"));

  return (PERIODS as number[]).includes(value) ? (value as StatsPeriod) : 7;
}

// Horas a texto: "45 min", "6.5 h" o "2.3 days".
function formatDuration(hours: number | null): string {
  if (hours === null) return "—";
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  if (hours < 48) return `${hours.toFixed(1)} h`;

  return `${(hours / 24).toFixed(1)} days`;
}

const RECENT_QUERY: IncidentQuery = { page: 1, limit: 5, sortBy: "created_at", order: "desc" };

const chartPlaceholder = (text: string, tone = "text-slate-500") => (
  <div className={`flex h-72 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm ${tone}`}>
    {text}
  </div>
);

export default function DashboardPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const days = readPeriod(params);

  const [loaded, setLoaded] = useState<LoadedStats | null>(null);

  useEffect(() => {
    let active = true;

    getIncidentStats(days)
      .then((stats) => {
        if (active) setLoaded({ days, stats, error: null });
      })
      .catch((error: unknown) => {
        if (active) {
          setLoaded({ days, stats: null, error: getApiErrorMessage(error, "Unable to load statistics.") });
        }
      });

    return () => {
      active = false;
    };
  }, [days]);

  // Mientras llega el período nuevo se siguen mostrando los números anteriores.
  const isLoading = loaded === null || loaded.days !== days;
  const stats = loaded?.stats ?? null;
  const error = isLoading ? null : loaded?.error ?? null;
  const show = (value: number) => (stats ? value : "—");

  const recent = useIncidentList(RECENT_QUERY);

  const scopeLabel =
    user?.role === "admin"
      ? "across the workspace"
      : user?.role === "technician"
        ? "assigned to you"
        : "you reported";

  const cards = [
    {
      title: "Total incidents",
      value: show(stats?.totals.total ?? 0),
      description: `Incidents ${scopeLabel}`,
      icon: Ticket,
      iconColor: "text-blue-600",
      iconBackground: "bg-blue-50",
    },
    {
      title: "Open",
      value: show(stats?.totals.open ?? 0),
      description: "Waiting for attention",
      icon: Clock,
      iconColor: "text-amber-600",
      iconBackground: "bg-amber-50",
    },
    {
      title: "In progress",
      value: show(stats?.totals.in_progress ?? 0),
      description: "Currently being handled",
      icon: LoaderCircle,
      iconColor: "text-violet-600",
      iconBackground: "bg-violet-50",
    },
    {
      title: "Resolved",
      value: show((stats?.totals.resolved ?? 0) + (stats?.totals.closed ?? 0)),
      description: "Resolved or closed",
      icon: CheckCircle2,
      iconColor: "text-emerald-600",
      iconBackground: "bg-emerald-50",
    },
  ];

  const maxPriority = Math.max(1, ...INCIDENT_PRIORITIES.map((priority) => stats?.active.byPriority[priority] ?? 0));

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
            <p className="mt-1 text-sm text-slate-500">Monitor and manage your IT support activity.</p>
          </div>

          <div role="group" aria-label="Period" className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
            {PERIODS.map((period) => (
              <button
                key={period}
                type="button"
                aria-pressed={period === days}
                onClick={() => {
                  const next = new URLSearchParams(params);
                  if (period === 7) next.delete("days");
                  else next.set("days", String(period));
                  setParams(next, { replace: true });
                }}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  period === days ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {period} days
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <StatCard key={card.title} {...card} />
          ))}
        </div>

        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          {!stats ? (
            error ? chartPlaceholder("Incident analytics unavailable.", "text-red-600") : chartPlaceholder("Loading incident analytics...")
          ) : (
            <Suspense fallback={chartPlaceholder("Loading incident analytics...")}>
              <div className={isLoading ? "opacity-60 transition-opacity" : "transition-opacity"}>
                <IncidentChart activity={stats.activity} days={stats.period.days} />
              </div>
            </Suspense>
          )}
        </div>

        <div className="space-y-6 xl:col-span-1">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Active by priority</h2>
            <p className="mt-1 text-sm text-slate-500">
              {stats ? `${stats.active.total} open or in progress` : "Open or in progress"}
            </p>

            <ul className="mt-5 space-y-3">
              {INCIDENT_PRIORITIES.map((priority) => {
                const count = stats?.active.byPriority[priority] ?? 0;

                return (
                  <li key={priority}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="text-slate-600">{priorityLabels[priority]}</span>
                      <span className="font-semibold tabular-nums text-slate-900">{show(count)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100">
                      <div
                        className="h-2 rounded-full bg-[#257de0] transition-all"
                        style={{ width: stats && count > 0 ? `${Math.max(4, (count / maxPriority) * 100)}%` : "0%" }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Quick summary</h2>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="text-red-600" size={20} />
                <div>
                  <p className="text-sm font-medium text-slate-700">Critical</p>
                  <p className="text-xs text-slate-400">Active incidents</p>
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900">{show(stats?.active.byPriority.critical ?? 0)}</p>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <UserX className="text-amber-600" size={20} />
                <div>
                  <p className="text-sm font-medium text-slate-700">Unassigned</p>
                  <p className="text-xs text-slate-400">Active incidents</p>
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900">{show(stats?.active.unassigned ?? 0)}</p>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Timer className="text-blue-600" size={20} />
                <div>
                  <p className="text-sm font-medium text-slate-700">Time to resolve</p>
                  <p className="text-xs text-slate-400">
                    {stats && stats.resolution.count > 0
                      ? `Median of ${stats.resolution.count} resolved · avg ${formatDuration(stats.resolution.averageHours)}`
                      : `None resolved in ${days} days`}
                  </p>
                </div>
              </div>
              <p className="shrink-0 whitespace-nowrap text-2xl font-bold text-slate-900">
                {stats ? formatDuration(stats.resolution.medianHours) : "—"}
              </p>
            </div>

            {error && (
              <p className="flex items-center gap-2 text-sm text-red-600">
                <AlertCircle size={16} /> Summary unavailable.
              </p>
            )}
          </section>
        </div>
      </div>

      <IncidentTable
        incidents={recent.incidents}
        isLoading={recent.isLoading}
        error={recent.error}
      />
    </div>
  );
}
