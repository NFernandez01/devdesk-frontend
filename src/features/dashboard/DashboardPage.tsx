import { lazy, Suspense, useEffect, useState } from "react";
import type { TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlarmClock,
  AlertCircle,
  AlertTriangle,
  Gauge,
  MessageSquareReply,
  TimerOff,
  CheckCircle2,
  Clock,
  LoaderCircle,
  Ticket,
  Timer,
  UserX,
} from "lucide-react";

import StatCard from "../../components/ui/StatCard";
import { useFormatters } from "../../i18n/format";
import { getApiErrorMessage } from "../../lib/errors";
import { useAuth } from "../auth/useAuth";
import IncidentTable from "../incidents/IncidentTable";
import { getIncidentStats } from "../incidents/incidentService";
import { INCIDENT_PRIORITIES } from "../incidents/incidentLabels";
import { useIncidentList } from "../incidents/useIncidentList";
import type { IncidentQuery } from "../incidents/incidentService";
import type { IncidentStats, SlaCompliance, StatsPeriod } from "../../types/stats";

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

// Horas a texto: "45 min", "6.5 h" o "2.3 days" ("6,5 h", "2,3 días").
function formatDuration(hours: number | null, t: TFunction, decimal: (value: number) => string): string {
  if (hours === null) return "—";
  if (hours < 1) return t("dashboard.duration.minutes", { value: Math.round(hours * 60) });
  if (hours < 48) return t("dashboard.duration.hours", { value: decimal(hours) });

  return t("dashboard.duration.days", { value: decimal(hours / 24) });
}

// Porcentaje de cumplimiento: verde desde 90 %, ámbar desde 75 %, rojo debajo.
function complianceTone(value: number | null): string {
  if (value === null) return "text-slate-900";
  if (value >= 90) return "text-emerald-600";
  if (value >= 75) return "text-amber-600";
  return "text-red-600";
}

function complianceDetail(item: SlaCompliance | undefined, days: number, t: TFunction): string {
  if (!item || item.total === 0) return t("dashboard.sla.nothingMeasured", { days });
  return t("dashboard.sla.onTime", { inTime: item.inTime, total: item.total });
}

const RECENT_QUERY: IncidentQuery = { page: 1, limit: 5, sortBy: "created_at", order: "desc" };

const chartPlaceholder = (text: string, tone = "text-slate-500") => (
  <div className={`flex h-72 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm ${tone}`}>
    {text}
  </div>
);

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { decimal } = useFormatters();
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
          setLoaded({ days, stats: null, error: getApiErrorMessage(error, t("dashboard.loadError")) });
        }
      });

    return () => {
      active = false;
    };
    // El texto de error se fija al cargar; no se recarga al cambiar de idioma.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  // Mientras llega el período nuevo se siguen mostrando los números anteriores.
  const isLoading = loaded === null || loaded.days !== days;
  const stats = loaded?.stats ?? null;
  const error = isLoading ? null : loaded?.error ?? null;
  const show = (value: number) => (stats ? value : "—");

  const recent = useIncidentList(RECENT_QUERY);

  const scope = user?.role === "admin" ? "admin" : user?.role === "technician" ? "technician" : "user";

  const cards = [
    {
      key: "total",
      title: t("dashboard.cards.total"),
      value: show(stats?.totals.total ?? 0),
      description: t(`dashboard.cards.totalDescription.${scope}`),
      icon: Ticket,
      iconColor: "text-blue-600",
      iconBackground: "bg-blue-50",
    },
    {
      key: "open",
      title: t("dashboard.cards.open"),
      value: show(stats?.totals.open ?? 0),
      description: t("dashboard.cards.openDescription"),
      icon: Clock,
      iconColor: "text-amber-600",
      iconBackground: "bg-amber-50",
    },
    {
      key: "in-progress",
      title: t("dashboard.cards.inProgress"),
      value: show(stats?.totals.in_progress ?? 0),
      description: t("dashboard.cards.inProgressDescription"),
      icon: LoaderCircle,
      iconColor: "text-violet-600",
      iconBackground: "bg-violet-50",
    },
    {
      key: "resolved",
      title: t("dashboard.cards.resolved"),
      value: show((stats?.totals.resolved ?? 0) + (stats?.totals.closed ?? 0)),
      description: t("dashboard.cards.resolvedDescription"),
      icon: CheckCircle2,
      iconColor: "text-emerald-600",
      iconBackground: "bg-emerald-50",
    },
  ];

  // Las colas son de soporte: el usuario común ve los números sin enlaces.
  const isStaff = user?.role === "admin" || user?.role === "technician";
  const overdue = stats?.sla.active.overdue ?? 0;
  const atRisk = stats?.sla.active.atRisk ?? 0;

  const slaItems = [
    {
      key: "first-response",
      label: t("dashboard.sla.firstResponse"),
      value: stats ? (stats.sla.firstResponse.compliance === null ? "—" : `${stats.sla.firstResponse.compliance}%`) : "—",
      tone: complianceTone(stats?.sla.firstResponse.compliance ?? null),
      detail: complianceDetail(stats?.sla.firstResponse, days, t),
      icon: MessageSquareReply,
    },
    {
      key: "resolution",
      label: t("dashboard.sla.resolution"),
      value: stats ? (stats.sla.resolution.compliance === null ? "—" : `${stats.sla.resolution.compliance}%`) : "—",
      tone: complianceTone(stats?.sla.resolution.compliance ?? null),
      detail: complianceDetail(stats?.sla.resolution, days, t),
      icon: Gauge,
    },
    {
      key: "overdue",
      label: t("dashboard.sla.overdue"),
      value: show(overdue),
      tone: overdue > 0 ? "text-red-600" : "text-slate-900",
      detail: t("dashboard.sla.overdueDetail"),
      icon: TimerOff,
      queue: "overdue",
    },
    {
      key: "at-risk",
      label: t("dashboard.sla.atRisk"),
      value: show(atRisk),
      tone: atRisk > 0 ? "text-amber-600" : "text-slate-900",
      detail: t("dashboard.sla.atRiskDetail"),
      icon: AlarmClock,
      queue: "at_risk",
    },
  ];

  const maxPriority = Math.max(1, ...INCIDENT_PRIORITIES.map((priority) => stats?.active.byPriority[priority] ?? 0));

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t("dashboard.title")}</h1>
            <p className="mt-1 text-sm text-slate-500">{t("dashboard.subtitle")}</p>
          </div>

          <div role="group" aria-label={t("dashboard.period")} className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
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
                {t("dashboard.periodOption", { days: period })}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(({ key, ...card }) => (
            <StatCard key={key} {...card} />
          ))}
        </div>

        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      </section>

      {isStaff && overdue > 0 && (
        <div role="status" className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center">
          <TimerOff size={19} className="shrink-0" />
          <p className="flex-1">
            <Trans i18nKey="dashboard.banner.overdue" count={overdue} components={{ strong: <strong /> }} />
            {atRisk > 0 && (
              <>
                {" "}
                <Trans i18nKey="dashboard.banner.atRisk" count={atRisk} components={{ strong: <strong /> }} />
              </>
            )}
            .
          </p>
          <Link to="/queues?queue=overdue" className="font-semibold underline underline-offset-2">
            {t("dashboard.banner.openQueue")}
          </Link>
        </div>
      )}

      <section aria-labelledby="sla-summary" className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-end">
          <div>
            <h2 id="sla-summary" className="text-lg font-semibold text-slate-900">{t("dashboard.sla.title")}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {t("dashboard.sla.subtitle", { days })}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {slaItems.map((item) => {
            const Icon = item.icon;
            const content = (
              <>
                <p className="flex items-center gap-2 text-sm font-medium text-slate-500">
                  <Icon size={16} aria-hidden="true" />
                  {item.label}
                </p>
                <p className={`mt-2 text-3xl font-bold tabular-nums tracking-tight ${item.tone}`}>{item.value}</p>
                <p className="mt-1 text-xs text-slate-400">{item.detail}</p>
              </>
            );

            return isStaff && item.queue ? (
              <Link
                key={item.key}
                to={`/queues?queue=${item.queue}`}
                className="block rounded-lg border border-slate-100 p-4 transition hover:border-blue-200 hover:bg-slate-50"
              >
                {content}
              </Link>
            ) : (
              <div key={item.key} className="rounded-lg border border-slate-100 p-4">
                {content}
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          {!stats ? (
            error ? chartPlaceholder(t("dashboard.chart.unavailable"), "text-red-600") : chartPlaceholder(t("dashboard.chart.loading"))
          ) : (
            <Suspense fallback={chartPlaceholder(t("dashboard.chart.loading"))}>
              <div className={isLoading ? "opacity-60 transition-opacity" : "transition-opacity"}>
                <IncidentChart activity={stats.activity} days={stats.period.days} />
              </div>
            </Suspense>
          )}
        </div>

        <div className="space-y-6 xl:col-span-1">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">{t("dashboard.byPriority.title")}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {stats ? t("dashboard.byPriority.count", { total: stats.active.total }) : t("dashboard.byPriority.empty")}
            </p>

            <ul className="mt-5 space-y-3">
              {INCIDENT_PRIORITIES.map((priority) => {
                const count = stats?.active.byPriority[priority] ?? 0;

                return (
                  <li key={priority}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="text-slate-600">{t(`incident.priority.${priority}`)}</span>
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
            <h2 className="text-lg font-semibold text-slate-900">{t("dashboard.summary.title")}</h2>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="text-red-600" size={20} />
                <div>
                  <p className="text-sm font-medium text-slate-700">{t("dashboard.summary.critical")}</p>
                  <p className="text-xs text-slate-400">{t("dashboard.summary.activeIncidents")}</p>
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900">{show(stats?.active.byPriority.critical ?? 0)}</p>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <UserX className="text-amber-600" size={20} />
                <div>
                  <p className="text-sm font-medium text-slate-700">{t("dashboard.summary.unassigned")}</p>
                  <p className="text-xs text-slate-400">{t("dashboard.summary.activeIncidents")}</p>
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900">{show(stats?.active.unassigned ?? 0)}</p>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Timer className="text-blue-600" size={20} />
                <div>
                  <p className="text-sm font-medium text-slate-700">{t("dashboard.summary.timeToResolve")}</p>
                  <p className="text-xs text-slate-400">
                    {stats && stats.resolution.count > 0
                      ? t("dashboard.summary.median", {
                          count: stats.resolution.count,
                          average: formatDuration(stats.resolution.averageHours, t, decimal),
                        })
                      : t("dashboard.summary.noneResolved", { days })}
                  </p>
                </div>
              </div>
              <p className="shrink-0 whitespace-nowrap text-2xl font-bold text-slate-900">
                {stats ? formatDuration(stats.resolution.medianHours, t, decimal) : "—"}
              </p>
            </div>

            {error && (
              <p className="flex items-center gap-2 text-sm text-red-600">
                <AlertCircle size={16} /> {t("dashboard.summary.unavailable")}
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
