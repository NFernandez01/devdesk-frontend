import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";

import type { ReturnState } from "../../lib/returnTo";

import type { Incident } from "../../types/incident";
import { useFormatters } from "../../i18n/format";
import { useNow } from "../../lib/useNow";
import SlaBadge from "../sla/SlaBadge";
import { priorityStyles, statusStyles } from "./incidentLabels";

interface IncidentTableProps {
  incidents: Incident[];
  isLoading?: boolean;
  error?: string | null;
  limit?: number;
  title?: string;
  description?: string;
  showViewAll?: boolean;
  // Filtros arriba de la tabla y paginación abajo (página de incidentes).
  toolbar?: ReactNode;
  footer?: ReactNode;
  emptyMessage?: string;
}

export default function IncidentTable({
  incidents,
  isLoading = false,
  error = null,
  limit,
  title,
  description,
  showViewAll = true,
  toolbar,
  footer,
  emptyMessage,
}: IncidentTableProps) {
  const { t } = useTranslation();
  const { date } = useFormatters();
  const navigate = useNavigate();
  const location = useLocation();
  const now = useNow();
  // El detalle recibe de dónde se vino (con filtros) para su enlace "Volver".
  const returnState: ReturnState = { from: location.pathname + location.search };

  const displayedIncidents =
    typeof limit === "number"
      ? incidents.slice(0, limit)
      : incidents;

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {title ?? t("incident.table.title")}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {description ?? t("incident.table.description")}
          </p>
        </div>

        {showViewAll && (
        <button
          type="button"
          onClick={() => navigate("/incidents")}
          className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
        >
          {t("incident.table.viewAll")}
          <ArrowUpRight size={16} />
        </button>
        )}
      </div>

      {toolbar}

      {isLoading ? (
        <div className="px-6 py-12 text-center text-sm text-slate-500">
          {t("incident.table.loading")}
        </div>
      ) : error ? (
        <div className="px-6 py-12 text-center text-sm text-red-600">
          {error}
        </div>
      ) : displayedIncidents.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-slate-500">
          {emptyMessage ?? t("incident.table.empty")}
        </div>
      ) : (
        <>
        <ul className="divide-y divide-slate-100 lg:hidden">
          {displayedIncidents.map((incident) => (
            <li key={incident.id} className="space-y-4 p-5">
              <div>
                <p className="text-xs font-semibold text-blue-600">#{incident.id}</p>
                <Link
                  to={`/incidents/${incident.id}`}
                  state={returnState}
                  className="mt-1 block break-words text-sm font-semibold text-slate-900 hover:text-blue-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  {incident.title}
                </Link>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className={`rounded-full px-3 py-1 font-medium ${priorityStyles[incident.priority]}`}>
                  <span className="sr-only">{t("incident.table.srPriority")}</span>{t(`incident.priority.${incident.priority}`)}
                </span>
                <span className={`rounded-full px-3 py-1 font-medium ${statusStyles[incident.status]}`}>
                  <span className="sr-only">{t("incident.table.srStatus")}</span>{t(`incident.status.${incident.status}`)}
                </span>
                <SlaBadge incident={incident} now={now} />
              </div>
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="min-w-0">
                  <dt className="text-slate-500">{t("incident.table.columns.createdBy")}</dt>
                  <dd className="mt-1 break-words font-medium text-slate-700">{incident.created_by_name ?? incident.created_by}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-slate-500">{t("incident.table.columns.assignedTo")}</dt>
                  <dd className="mt-1 break-words font-medium text-slate-700">{incident.assigned_to_name ?? incident.assigned_to ?? t("incident.unassigned")}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">{t("incident.table.columns.created")}</dt>
                  <dd className="mt-1 font-medium text-slate-700">{date(incident.created_at)}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-4 font-semibold">{t("incident.table.columns.incident")}</th>
                <th className="px-6 py-4 font-semibold">{t("incident.table.columns.createdBy")}</th>
                <th className="px-6 py-4 font-semibold">{t("incident.table.columns.assignedTo")}</th>
                <th className="px-6 py-4 font-semibold">{t("incident.table.columns.priority")}</th>
                <th className="px-6 py-4 font-semibold">{t("incident.table.columns.status")}</th>
                <th className="px-6 py-4 font-semibold">{t("incident.table.columns.sla")}</th>
                <th className="px-6 py-4 font-semibold">{t("incident.table.columns.created")}</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {displayedIncidents.map((incident) => (
                <tr
                  key={incident.id}
                  onClick={() => navigate(`/incidents/${incident.id}`, { state: returnState })}
                  className="cursor-pointer transition hover:bg-slate-50"
                >
                  <td className="max-w-md px-6 py-4">
                    <p className="text-sm font-semibold text-blue-600">
                      #{incident.id}
                    </p>
                    {/* Enlace real: se puede abrir con teclado o en otra pestaña. */}
                    <Link
                      to={`/incidents/${incident.id}`}
                      state={returnState}
                      onClick={(event) => event.stopPropagation()}
                      className="mt-1 block truncate text-sm text-slate-700 hover:text-blue-700 hover:underline"
                    >
                      {incident.title}
                    </Link>
                  </td>

                  <td className="max-w-48 truncate px-6 py-4 text-sm text-slate-600">
                    {incident.created_by_name ?? incident.created_by}
                  </td>

                  <td className="max-w-48 truncate px-6 py-4 text-sm text-slate-600">
                    {incident.assigned_to_name ?? incident.assigned_to ?? (
                      <span className="text-slate-400">{t("incident.unassigned")}</span>
                    )}
                  </td>

                  <td className="px-6 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${priorityStyles[incident.priority]}`}>
                      {t(`incident.priority.${incident.priority}`)}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[incident.status]}`}>
                      {t(`incident.status.${incident.status}`)}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    {incident.sla ? <SlaBadge incident={incident} now={now} /> : <span className="text-sm text-slate-400">—</span>}
                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                    {date(incident.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}

      {footer}
    </section>
  );
}
