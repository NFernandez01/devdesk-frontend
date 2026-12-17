import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { AlertCircle, LoaderCircle, ScrollText, X } from "lucide-react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import PaginationControls from "../../components/ui/PaginationControls";
import { useFormatters } from "../../i18n/format";
import { getApiErrorMessage } from "../../lib/errors";
import {
  readDate,
  readLimit,
  readOption,
  readPage,
  startOfDayIso,
  startOfNextDayIso,
  withParams,
} from "../../lib/searchParams";
import { INCIDENT_PRIORITIES, INCIDENT_STATUSES } from "../incidents/incidentLabels";
import { formatPolicyMinutes } from "../sla/slaLabels";
import { getAuditLogs, type AuditQuery } from "./auditService";
import type { AuditAction, AuditLogEntry, AuditTargetType } from "../../types/audit";
import type { IncidentPriority, IncidentStatus } from "../../types/incident";
import type { UserRole } from "../../types/user";
import type { Pagination } from "../../types/pagination";

const ACTIONS: AuditAction[] = [
  "user.create",
  "user.role_change",
  "user.status_change",
  "incident.status_change",
  "incident.priority_change",
  "incident.assign",
  "sla.policy_update",
];

const TARGET_TYPES: AuditTargetType[] = ["user", "incident", "sla_policy"];
const ROLES: UserRole[] = ["admin", "technician", "user"];

const text = (value: unknown) => (typeof value === "string" ? value : value == null ? "" : String(value));

const isPriority = (value: unknown): value is IncidentPriority => INCIDENT_PRIORITIES.includes(value as IncidentPriority);
const isStatus = (value: unknown): value is IncidentStatus => INCIDENT_STATUSES.includes(value as IncidentStatus);
const isRole = (value: unknown): value is UserRole => ROLES.includes(value as UserRole);

const DEFAULTS = { page: 1, limit: 10 };

const fieldClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

// Resumen legible del cambio a partir de "details" (antes y después).
function describeChange(entry: AuditLogEntry, t: TFunction): string {
  const { details } = entry;
  const priority = (value: unknown) => (isPriority(value) ? t(`incident.priority.${value}`) : text(value));
  const status = (value: unknown) => (isStatus(value) ? t(`incident.status.${value}`) : text(value));
  const role = (value: unknown) => (isRole(value) ? t(`users.roles.${value}`) : text(value));
  const minutes = (value: unknown) => (typeof value === "number" ? formatPolicyMinutes(value, t) : "—");

  switch (entry.action) {
    case "user.create":
      return t("audit.change.created", { role: role(details.role), email: text(details.email) });
    case "user.role_change":
      return `${role(details.from)} → ${role(details.to)}`;
    case "user.status_change":
      return details.to === true ? t("audit.change.reactivated") : t("audit.change.deactivated");
    case "incident.status_change":
      return `${status(details.from)} → ${status(details.to)}`;
    case "incident.priority_change":
      return `${priority(details.from)} → ${priority(details.to)}`;
    case "incident.assign":
      return `${text(details.fromName) || t("incident.unassigned")} → ${text(details.toName) || `#${text(details.to)}`}`;
    case "sla.policy_update": {
      const from = (details.from ?? {}) as Record<string, unknown>;
      const to = (details.to ?? {}) as Record<string, unknown>;

      return t("audit.change.policy", {
        priority: priority(details.priority),
        firstFrom: minutes(from.firstResponseMinutes),
        firstTo: minutes(to.firstResponseMinutes),
        resolutionFrom: minutes(from.resolutionMinutes),
        resolutionTo: minutes(to.resolutionMinutes),
      });
    }
    default:
      return "";
  }
}

interface Loaded {
  key: string;
  entries: AuditLogEntry[];
  pagination: Pagination | null;
  error: string | null;
}

export default function AuditLogPage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const { t } = useTranslation();
  const { dateTimeSeconds: formatDateTime } = useFormatters();

  const page = readPage(params);
  const limit = readLimit(params);
  const action = readOption(params, "action", ACTIONS);
  const targetType = readOption(params, "targetType", TARGET_TYPES);
  const rawTargetId = params.get("targetId") ?? "";
  const targetId = targetType && /^[1-9]\d{0,17}$/.test(rawTargetId) ? rawTargetId : undefined;
  const from = readDate(params, "from");
  const to = readDate(params, "to");

  function update(changes: Record<string, string | number | undefined>) {
    setParams(withParams(params, changes, DEFAULTS), { replace: true });
  }

  const query = useMemo<AuditQuery>(() => ({
    page,
    limit,
    action,
    targetType,
    targetId,
    from: from ? startOfDayIso(from) : undefined,
    to: to ? startOfNextDayIso(to) : undefined,
  }), [page, limit, action, targetType, targetId, from, to]);

  const queryKey = JSON.stringify(query);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let active = true;
    const current = JSON.parse(queryKey) as AuditQuery;

    getAuditLogs(current)
      .then((result) => {
        if (!active) return;
        setLoaded({ key: queryKey, entries: result.data, pagination: result.pagination, error: null });

        if (result.pagination.totalPages > 0 && current.page > result.pagination.totalPages) {
          setParams((prev) => withParams(prev, { page: result.pagination.totalPages }, DEFAULTS), { replace: true });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoaded({ key: queryKey, entries: [], pagination: null, error: getApiErrorMessage(error, t("audit.loadError")) });
        }
      });

    return () => {
      active = false;
    };
    // El texto de error se fija al cargar; no se recarga al cambiar de idioma.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey, setParams]);

  const isLoading = loaded?.key !== queryKey;
  const entries = loaded?.entries ?? [];
  const pagination = loaded?.pagination ?? null;
  const error = isLoading ? null : loaded?.error ?? null;
  const hasFilters = Boolean(action || targetType || from || to);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t("audit.title")}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {t("audit.subtitle")}
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-5 py-4">
          <select
            value={action ?? ""}
            onChange={(event) => update({ action: event.target.value })}
            aria-label={t("audit.actionLabel")}
            className={fieldClass}
          >
            <option value="">{t("audit.allActions")}</option>
            {ACTIONS.map((value) => (
              <option key={value} value={value}>{t(`audit.actions.${value}`)}</option>
            ))}
          </select>

          <select
            value={targetType ?? ""}
            onChange={(event) => update({ targetType: event.target.value, targetId: undefined })}
            aria-label={t("audit.targetLabel")}
            className={fieldClass}
          >
            <option value="">{t("audit.allTargets")}</option>
            {TARGET_TYPES.map((value) => (
              <option key={value} value={value}>{t(`audit.targets.${value}`)}</option>
            ))}
          </select>

          <label className="flex items-center gap-2 text-sm text-slate-500">
            {t("audit.from")}
            <input type="date" value={from} max={to || undefined} onChange={(event) => update({ from: event.target.value })} aria-label={t("audit.fromDate")} className={fieldClass} />
          </label>

          <label className="flex items-center gap-2 text-sm text-slate-500">
            {t("audit.to")}
            <input type="date" value={to} min={from || undefined} onChange={(event) => update({ to: event.target.value })} aria-label={t("audit.toDate")} className={fieldClass} />
          </label>

          {targetId && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
              {targetType && t("audit.onlyTarget", { target: t(`audit.targetSingular.${targetType}`), id: targetId })}
              <button type="button" onClick={() => update({ targetId: undefined })} aria-label={t("audit.showAllTargets")} className="rounded-full p-0.5 hover:bg-blue-100">
                <X size={12} />
              </button>
            </span>
          )}

          {(hasFilters || targetId) && (
            <button
              type="button"
              onClick={() => setParams(withParams(new URLSearchParams(), { limit }, DEFAULTS), { replace: true })}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
            >
              <X size={15} />
              {t("audit.clearFilters")}
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">{t("audit.columns.when")}</th>
                <th className="px-5 py-3.5">{t("audit.columns.who")}</th>
                <th className="px-5 py-3.5">{t("audit.columns.action")}</th>
                <th className="px-5 py-3.5">{t("audit.columns.target")}</th>
                <th className="px-5 py-3.5">{t("audit.columns.change")}</th>
                <th className="px-5 py-3.5">{t("audit.columns.from")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {isLoading && entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <LoaderCircle size={24} className="mx-auto animate-spin text-blue-600" />
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center text-red-600">
                    <AlertCircle size={22} className="mx-auto mb-2" />
                    {error}
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center text-slate-500">
                    <ScrollText size={24} className="mx-auto mb-2 text-slate-300" />
                    {hasFilters || targetId ? t("audit.emptyFiltered") : t("audit.empty")}
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.id} className={isLoading ? "opacity-60" : undefined}>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">{formatDateTime(entry.created_at)}</td>
                    <td className="px-5 py-3.5 font-medium text-slate-800">{entry.actor_name}</td>
                    <td className="px-5 py-3.5 text-slate-700">{ACTIONS.includes(entry.action) ? t(`audit.actions.${entry.action}`) : entry.action}</td>
                    <td className="max-w-56 px-5 py-3.5">
                      {entry.target_type === "incident" ? (
                        <Link to={`/incidents/${entry.target_id}`} state={{ from: location.pathname + location.search }} className="block truncate text-blue-600 hover:underline">
                          #{entry.target_id} {entry.target_label ?? ""}
                        </Link>
                      ) : entry.target_type === "sla_policy" ? (
                        <Link to="/sla" className="block truncate text-blue-600 hover:underline">
                          {t("audit.slaPolicy")}
                        </Link>
                      ) : (
                        <span className="block truncate text-slate-700">
                          {entry.target_label ?? t("audit.userTarget", { id: entry.target_id })}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{describeChange(entry, t)}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-400" title={entry.user_agent ?? undefined}>
                      {entry.ip_address ?? "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination && (
          <PaginationControls
            pagination={pagination}
            itemLabel={t("audit.entries")}
            disabled={isLoading}
            onPageChange={(next) => update({ page: next })}
            onLimitChange={(next) => update({ limit: next })}
          />
        )}
      </div>
    </section>
  );
}
