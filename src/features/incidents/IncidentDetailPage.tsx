import { useCallback, useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CircleDot,
  LoaderCircle,
  ScrollText,
  X,
} from "lucide-react";

import { useFormatters } from "../../i18n/format";
import { getApiErrorMessage, getApiErrorStatus } from "../../lib/errors";
import { readReturnTo } from "../../lib/returnTo";
import { useAuth } from "../auth/useAuth";
import { getUsers } from "../users/userService";
import IncidentComments from "./IncidentComments";
import IncidentSlaPanel from "../sla/IncidentSlaPanel";
import {
  assignIncident,
  getIncident,
  getIncidentHistory,
  updateIncidentPriority,
  updateIncidentStatus,
} from "./incidentService";
import {
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  priorityStyles,
  statusStyles,
} from "./incidentLabels";
import type {
  Incident,
  IncidentHistoryEntry,
  IncidentPriority,
  IncidentStatus,
} from "../../types/incident";
import type { User } from "../../types/user";

type Field = "status" | "priority" | "assignee";

interface Loaded {
  id: string;
  incident: Incident | null;
  history: IncidentHistoryEntry[];
  error: string | null;
}

const selectClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";

export default function IncidentDetailPage() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const { t } = useTranslation();
  const { dateTime: formatDateTime } = useFormatters();

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [technicians, setTechnicians] = useState<User[]>([]);
  const [savingField, setSavingField] = useState<Field | null>(null);
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const load = useCallback(async (incidentId: string): Promise<Loaded> => {
    try {
      const [incident, history] = await Promise.all([
        getIncident(incidentId),
        getIncidentHistory(incidentId),
      ]);

      return { id: incidentId, incident, history, error: null };
    } catch (error) {
      // 404 también cubre "existe pero no tenés acceso": la API no
      // distingue los dos casos a propósito.
      const status = getApiErrorStatus(error);

      return {
        id: incidentId,
        incident: null,
        history: [],
        error:
          status === 404 || status === 400
            ? t("incident.detail.notFound")
            : getApiErrorMessage(error, t("incident.detail.loadError")),
      };
    }
  }, [t]);

  useEffect(() => {
    let active = true;

    void load(id).then((result) => {
      if (active) setLoaded(result);
    });

    return () => {
      active = false;
    };
  }, [id, load]);

  const isAdmin = user?.role === "admin";

  // Técnicos activos para asignar (solo admins).
  useEffect(() => {
    if (!isAdmin) return;

    let active = true;

    getUsers({ page: 1, limit: 100, role: "technician", status: "active" })
      .then((result) => {
        if (active) setTechnicians(result.data);
      })
      .catch(() => {
        // Sin la lista, el selector solo muestra al técnico actual.
      });

    return () => {
      active = false;
    };
  }, [isAdmin]);

  const isLoading = loaded?.id !== id;
  const incident = isLoading ? null : loaded?.incident ?? null;
  const history = isLoading ? [] : loaded?.history ?? [];

  // Las mismas reglas que aplica la API (la API es la que decide; acá solo
  // se ocultan controles que no van a funcionar).
  const isAssignedTechnician =
    user?.role === "technician" && incident !== null && String(incident.assigned_to) === String(user.id);
  const canChangeStatus = isAdmin || isAssignedTechnician;
  const canManage = isAdmin;

  async function runAction(field: Field, action: () => Promise<unknown>, message: string) {
    setSavingField(field);
    setActionError("");
    setSuccessMessage("");

    try {
      await action();
      setLoaded(await load(id));
      setSuccessMessage(message);
    } catch (error) {
      setActionError(getApiErrorMessage(error));
    } finally {
      setSavingField(null);
    }
  }

  if (isLoading) {
    return (
      <section className="flex min-h-64 items-center justify-center">
        <LoaderCircle size={26} className="animate-spin text-blue-600" />
      </section>
    );
  }

  if (!incident) {
    return (
      <section className="space-y-6">
        <BackLink />
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
          <AlertCircle size={28} className="mx-auto text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-700">{loaded?.error}</p>
        </div>
      </section>
    );
  }

  // Si el técnico asignado ya no está activo, igual se muestra en el selector.
  const assigneeOptions =
    incident.assigned_to && !technicians.some((item) => String(item.id) === String(incident.assigned_to))
      ? [{ id: String(incident.assigned_to), name: t("incident.detail.inactive", { name: incident.assigned_to_name ?? incident.assigned_to }), disabled: true }]
      : [];

  return (
    <section className="space-y-6">
      <BackLink />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-blue-600">{t("incident.detail.heading", { id: incident.id })}</p>
          <h1 className="mt-1 break-words text-2xl font-bold tracking-tight text-slate-900">
            {incident.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("incident.detail.openedBy", { name: incident.created_by_name ?? incident.created_by, date: formatDateTime(incident.created_at) })}
          </p>
        </div>

        <div className="flex shrink-0 gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${priorityStyles[incident.priority]}`}>
            {t(`incident.priority.${incident.priority}`)}
          </span>
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[incident.status]}`}>
            {t(`incident.status.${incident.status}`)}
          </span>
        </div>
      </div>

      {actionError && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span className="flex-1">{actionError}</span>
          <button type="button" onClick={() => setActionError("")} aria-label={t("incident.detail.dismissError")} className="rounded p-1 hover:bg-red-100">
            <X size={16} />
          </button>
        </div>
      )}

      {successMessage && (
        <div role="status" className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={19} />
          <span className="flex-1">{successMessage}</span>
          <button type="button" onClick={() => setSuccessMessage("")} aria-label={t("incident.detail.dismissMessage")} className="rounded p-1 hover:bg-emerald-100">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">{t("incident.detail.description")}</h2>
            {/* React escapa el texto: el contenido del usuario nunca se interpreta como HTML. */}
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
              {incident.description}
            </p>
          </div>

          <IncidentComments
            incidentId={incident.id}
            currentUserId={user?.id === undefined ? undefined : String(user.id)}
            closed={incident.status === "closed"}
            onCommentAdded={() => {
              // Un comentario cambia "Last update": se refresca en segundo plano.
              void load(id).then((result) => {
                if (result.incident) setLoaded(result);
              });
            }}
          />

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">{t("incident.detail.history")}</h2>
            <ol className="mt-4 space-y-4">
              <li className="flex gap-3">
                <CircleDot size={18} className="mt-0.5 shrink-0 text-slate-400" />
                <div className="text-sm">
                  <p className="text-slate-700">
                    <Trans
                      i18nKey="incident.detail.historyOpened"
                      values={{ name: incident.created_by_name ?? incident.created_by }}
                      components={{ name: <span className="font-medium" /> }}
                    />
                  </p>
                  <p className="text-xs text-slate-400">{formatDateTime(incident.created_at)}</p>
                </div>
              </li>
              {history.map((entry) => (
                <li key={entry.id} className="flex gap-3">
                  <CircleDot size={18} className="mt-0.5 shrink-0 text-blue-500" />
                  <div className="text-sm">
                    <p className="text-slate-700">
                      <Trans
                        i18nKey={entry.old_status ? "incident.detail.historyChangedFrom" : "incident.detail.historyChanged"}
                        values={{
                          name: entry.changed_by_name,
                          from: entry.old_status ? t(`incident.status.${entry.old_status}`) : "",
                          to: t(`incident.status.${entry.new_status}`),
                        }}
                        components={{ name: <span className="font-medium" />, status: <span className="font-medium" /> }}
                      />
                    </p>
                    <p className="text-xs text-slate-400">{formatDateTime(entry.changed_at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <aside className="space-y-6">
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">{t("incident.detail.details")}</h2>

            <div>
              <label htmlFor="incident-status" className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-700">
                {t("incident.detail.status")}
                {savingField === "status" && <LoaderCircle size={14} className="animate-spin text-blue-600" />}
              </label>
              <select
                id="incident-status"
                value={incident.status}
                disabled={!canChangeStatus || savingField !== null}
                title={canChangeStatus ? undefined : t("incident.detail.statusLocked")}
                onChange={(event) => {
                  const status = event.target.value as IncidentStatus;
                  void runAction("status", () => updateIncidentStatus(incident.id, status), t("incident.detail.statusChanged", { status: t(`incident.status.${status}`) }));
                }}
                className={selectClass}
              >
                {INCIDENT_STATUSES.map((value) => (
                  <option key={value} value={value}>{t(`incident.status.${value}`)}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="incident-priority" className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-700">
                {t("incident.detail.priority")}
                {savingField === "priority" && <LoaderCircle size={14} className="animate-spin text-blue-600" />}
              </label>
              <select
                id="incident-priority"
                value={incident.priority}
                disabled={!canManage || savingField !== null}
                title={canManage ? undefined : t("incident.detail.priorityLocked")}
                onChange={(event) => {
                  const priority = event.target.value as IncidentPriority;
                  void runAction("priority", () => updateIncidentPriority(incident.id, priority), t("incident.detail.priorityChanged", { priority: t(`incident.priority.${priority}`) }));
                }}
                className={selectClass}
              >
                {INCIDENT_PRIORITIES.map((value) => (
                  <option key={value} value={value}>{t(`incident.priority.${value}`)}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="incident-assignee" className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-700">
                {t("incident.detail.assignee")}
                {savingField === "assignee" && <LoaderCircle size={14} className="animate-spin text-blue-600" />}
              </label>
              {canManage ? (
                <select
                  id="incident-assignee"
                  value={incident.assigned_to ? String(incident.assigned_to) : ""}
                  disabled={savingField !== null}
                  onChange={(event) => {
                    const technician = technicians.find((item) => String(item.id) === event.target.value);
                    if (!technician) return;
                    void runAction("assignee", () => assignIncident(incident.id, String(technician.id)), t("incident.detail.assigned", { name: technician.name }));
                  }}
                  className={selectClass}
                >
                  {!incident.assigned_to && <option value="" disabled>{t("incident.detail.chooseTechnician")}</option>}
                  {assigneeOptions.map((option) => (
                    <option key={option.id} value={option.id} disabled={option.disabled}>{option.name}</option>
                  ))}
                  {technicians.map((technician) => (
                    <option key={technician.id} value={String(technician.id)}>{technician.name}</option>
                  ))}
                </select>
              ) : (
                <p id="incident-assignee" className="text-sm text-slate-700">
                  {incident.assigned_to_name ?? <span className="text-slate-400">{t("incident.detail.notAssigned")}</span>}
                </p>
              )}
            </div>

            {canManage && (
              <Link
                to={`/audit?targetType=incident&targetId=${incident.id}`}
                className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                <ScrollText size={15} />
                {t("incident.detail.viewAudit")}
              </Link>
            )}

            <dl className="space-y-2 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">{t("incident.detail.created")}</dt>
                <dd className="text-right text-slate-700">{formatDateTime(incident.created_at)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">{t("incident.detail.updated")}</dt>
                <dd className="text-right text-slate-700">{formatDateTime(incident.updated_at)}</dd>
              </div>
            </dl>
          </div>

          {incident.sla && <IncidentSlaPanel sla={incident.sla} />}
        </aside>
      </div>
    </section>
  );
}

function BackLink() {
  const { t } = useTranslation();
  const location = useLocation();
  const back = readReturnTo(location.state);

  return (
    <Link to={back.to} className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800">
      <ArrowLeft size={16} />
      {t(`incident.back.${back.label}`)}
    </Link>
  );
}
