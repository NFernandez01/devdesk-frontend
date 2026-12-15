import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

import type {
  Incident,
  IncidentStatus,
  IncidentPriority,
} from "../../types/incident";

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

const statusStyles: Record<IncidentStatus, string> = {
  open: "bg-blue-50 text-blue-700",
  in_progress: "bg-amber-50 text-amber-700",
  resolved: "bg-emerald-50 text-emerald-700",
  closed: "bg-slate-100 text-slate-600",
};

const priorityStyles: Record<IncidentPriority, string> = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-blue-50 text-blue-700",
  high: "bg-orange-50 text-orange-700",
  critical: "bg-red-50 text-red-700",
};

const statusLabels: Record<IncidentStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
  closed: "Closed",
};

export default function IncidentTable({
  incidents,
  isLoading = false,
  error = null,
  limit,
  title = "Recent incidents",
  description = "Latest support requests across your workspace.",
  showViewAll = true,
  toolbar,
  footer,
  emptyMessage = "No incidents found.",
}: IncidentTableProps) {
  const navigate = useNavigate();

  const displayedIncidents =
    typeof limit === "number"
      ? incidents.slice(0, limit)
      : incidents;

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {title}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {description}
          </p>
        </div>

        {showViewAll && (
        <button
          type="button"
          onClick={() => navigate("/incidents")}
          className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
        >
          View all
          <ArrowUpRight size={16} />
        </button>
        )}
      </div>

      {toolbar}

      {isLoading ? (
        <div className="px-6 py-12 text-center text-sm text-slate-500">
          Loading incidents...
        </div>
      ) : error ? (
        <div className="px-6 py-12 text-center text-sm text-red-600">
          {error}
        </div>
      ) : displayedIncidents.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-slate-500">
          {emptyMessage}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-4 font-semibold">Incident</th>
                <th className="px-6 py-4 font-semibold">Created by</th>
                <th className="px-6 py-4 font-semibold">Assigned to</th>
                <th className="px-6 py-4 font-semibold">Priority</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">Created</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {displayedIncidents.map((incident) => (
                <tr
                  key={incident.id}
                  className="transition hover:bg-slate-50"
                >
                  <td className="px-6 py-4">
                    <p className="text-sm font-semibold text-blue-600">
                      {incident.id}
                    </p>
                    <p className="mt-1 text-sm text-slate-700">
                      {incident.title}
                    </p>
                  </td>

                  <td className="max-w-48 truncate px-6 py-4 text-sm text-slate-600">
                    {incident.created_by}
                  </td>

                  <td className="max-w-48 truncate px-6 py-4 text-sm text-slate-600">
                    {incident.assigned_to ?? (
                      <span className="text-slate-400">Unassigned</span>
                    )}
                  </td>

                  <td className="px-6 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${priorityStyles[incident.priority]}`}>
                      {incident.priority}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[incident.status]}`}>
                      {statusLabels[incident.status]}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                    {new Date(incident.created_at).toLocaleDateString("en-US")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {footer}
    </section>
  );
}
