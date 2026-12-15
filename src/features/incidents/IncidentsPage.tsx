import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Plus, Search, X } from "lucide-react";

import PaginationControls from "../../components/ui/PaginationControls";
import { useDebouncedValue } from "../../lib/useDebouncedValue";
import {
  readDate,
  readLimit,
  readOption,
  readPage,
  readText,
  startOfDayIso,
  startOfNextDayIso,
  withParams,
} from "../../lib/searchParams";
import { useAuth } from "../auth/useAuth";
import { getUsers } from "../users/userService";
import CreateIncidentDialog from "./CreateIncidentDialog";
import IncidentTable from "./IncidentTable";
import { useIncidentList } from "./useIncidentList";
import type { IncidentQuery, IncidentSort } from "./incidentService";
import type { IncidentPriority, IncidentStatus } from "../../types/incident";
import type { User } from "../../types/user";

const STATUSES: IncidentStatus[] = ["open", "in_progress", "resolved", "closed"];
const PRIORITIES: IncidentPriority[] = ["critical", "high", "medium", "low"];

// Cada opción de orden combina columna y dirección.
const SORT_OPTIONS = {
  newest: { label: "Newest first", sortBy: "created_at", order: "desc" },
  oldest: { label: "Oldest first", sortBy: "created_at", order: "asc" },
  updated: { label: "Recently updated", sortBy: "updated_at", order: "desc" },
  priority: { label: "Highest priority", sortBy: "priority", order: "desc" },
} as const satisfies Record<string, { label: string; sortBy: IncidentSort; order: "asc" | "desc" }>;

type SortKey = keyof typeof SORT_OPTIONS;

const SORT_KEYS = Object.keys(SORT_OPTIONS) as SortKey[];

const statusLabels: Record<IncidentStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
  closed: "Closed",
};

const priorityLabels: Record<IncidentPriority, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

const DEFAULTS = { sort: "newest", limit: 10, page: 1 };

const fieldClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export default function IncidentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);

  // Estado de la página leído de la URL: se puede compartir el enlace y
  // sobrevive a una recarga.
  const page = readPage(params);
  const limit = readLimit(params);
  const status = readOption(params, "status", STATUSES);
  const priority = readOption(params, "priority", PRIORITIES);
  const sort = readOption(params, "sort", SORT_KEYS) ?? "newest";
  const urlSearch = readText(params, "search");
  const from = readDate(params, "from");
  const to = readDate(params, "to");
  const assignee = isAdmin ? params.get("assignee") ?? "" : "";

  function update(changes: Record<string, string | number | undefined>) {
    setParams(withParams(params, changes, DEFAULTS), { replace: true });
  }

  // La búsqueda se escribe en un estado local y llega a la URL (y a la API)
  // recién cuando el usuario deja de tipear.
  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchInput.trim());

  useEffect(() => {
    if (debouncedSearch !== urlSearch) {
      update({ search: debouncedSearch });
    }
    // Solo reacciona a lo que el usuario escribió.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // Lista de técnicos para el filtro "Assigned to" (solo admins).
  const [technicians, setTechnicians] = useState<User[]>([]);

  useEffect(() => {
    if (!isAdmin) return;

    let active = true;

    getUsers({ page: 1, limit: 100, role: "technician" })
      .then((result) => {
        if (active) setTechnicians(result.data);
      })
      .catch(() => {
        // Sin la lista, el filtro queda con "Any" y "Unassigned".
      });

    return () => {
      active = false;
    };
  }, [isAdmin]);

  const query = useMemo<IncidentQuery>(() => {
    const { sortBy, order } = SORT_OPTIONS[sort];

    return {
      page,
      limit,
      status,
      priority,
      search: urlSearch || undefined,
      sortBy,
      order,
      assignedTo: assignee && assignee !== "unassigned" ? assignee : undefined,
      unassigned: assignee === "unassigned" || undefined,
      createdFrom: from ? startOfDayIso(from) : undefined,
      createdTo: to ? startOfNextDayIso(to) : undefined,
    };
  }, [page, limit, status, priority, urlSearch, sort, assignee, from, to]);

  const { incidents, pagination, isLoading, error } = useIncidentList(query);

  // Si la página pedida ya no existe (por ejemplo, después de filtrar),
  // volver a la última que sí tiene resultados.
  useEffect(() => {
    if (!isLoading && pagination && pagination.totalPages > 0 && page > pagination.totalPages) {
      update({ page: pagination.totalPages });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination, page, isLoading]);

  const hasFilters = Boolean(status || priority || urlSearch || from || to || assignee);

  function clearFilters() {
    setSearchInput("");
    setParams(withParams(new URLSearchParams(), { limit, sort }, DEFAULTS), { replace: true });
  }

  const toolbar = (
    <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            maxLength={100}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search title or description..."
            aria-label="Search incidents"
            className={`${fieldClass} w-full pl-9`}
          />
        </div>

        <select
          value={sort}
          onChange={(event) => update({ sort: event.target.value })}
          aria-label="Sort incidents"
          className={fieldClass}
        >
          {SORT_KEYS.map((key) => (
            <option key={key} value={key}>
              {SORT_OPTIONS[key].label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={status ?? ""}
          onChange={(event) => update({ status: event.target.value })}
          aria-label="Filter by status"
          className={fieldClass}
        >
          <option value="">All statuses</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {statusLabels[value]}
            </option>
          ))}
        </select>

        <select
          value={priority ?? ""}
          onChange={(event) => update({ priority: event.target.value })}
          aria-label="Filter by priority"
          className={fieldClass}
        >
          <option value="">All priorities</option>
          {PRIORITIES.map((value) => (
            <option key={value} value={value}>
              {priorityLabels[value]}
            </option>
          ))}
        </select>

        {isAdmin && (
          <select
            value={assignee}
            onChange={(event) => update({ assignee: event.target.value })}
            aria-label="Filter by technician"
            className={fieldClass}
          >
            <option value="">Any technician</option>
            <option value="unassigned">Unassigned</option>
            {technicians.map((technician) => (
              <option key={technician.id} value={technician.id}>
                {technician.name}
              </option>
            ))}
          </select>
        )}

        <label className="flex items-center gap-2 text-sm text-slate-500">
          From
          <input
            type="date"
            value={from}
            max={to || undefined}
            onChange={(event) => update({ from: event.target.value })}
            aria-label="Created from"
            className={fieldClass}
          />
        </label>

        <label className="flex items-center gap-2 text-sm text-slate-500">
          To
          <input
            type="date"
            value={to}
            min={from || undefined}
            onChange={(event) => update({ to: event.target.value })}
            aria-label="Created to"
            className={fieldClass}
          />
        </label>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
            <X size={15} />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Incidents
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage and monitor support incidents.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <Plus size={18} />
          New incident
        </button>
      </div>

      {showCreate && (
        <CreateIncidentDialog
          onClose={() => setShowCreate(false)}
          onCreated={(incident) => navigate(`/incidents/${incident.id}`)}
        />
      )}

      <IncidentTable
        incidents={incidents}
        isLoading={isLoading}
        error={error}
        title={user?.role === "technician" ? "Assigned to me" : isAdmin ? "All incidents" : "My incidents"}
        description="Filter, search and sort. Filters are kept in the page link."
        showViewAll={false}
        toolbar={toolbar}
        emptyMessage={hasFilters ? "No incidents match these filters." : "No incidents found."}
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
    </section>
  );
}
