import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Users,
  UserPlus,
  Search,
  RefreshCw,
  ShieldCheck,
  Wrench,
  X,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  CalendarDays,
  UserCheck,
  UserX,
} from "lucide-react";

import PaginationControls from "../../components/ui/PaginationControls";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import { getInitials } from "../../lib/initials";
import { useDebouncedValue } from "../../lib/useDebouncedValue";
import {
  readLimit,
  readOption,
  readPage,
  readText,
  withParams,
} from "../../lib/searchParams";
import { useAuth } from "../auth/useAuth";
import {
  createUser,
  getUsers,
  updateUserRole,
  updateUserStatus,
  type CreateUserData,
  type UserQuery,
  type UserSummary,
} from "./userService";

import type { Pagination } from "../../types/pagination";
import type { User, UserRole } from "../../types/user";

const ROLES: UserRole[] = ["admin", "technician", "user"];
const STATUSES = ["active", "inactive"] as const;
const DEFAULTS = { page: 1, limit: 10 };

const roleLabels: Record<UserRole, string> = {
  admin: "Administrator",
  technician: "Technician",
  user: "User",
};

const roleStyles: Record<UserRole, string> = {
  admin: "bg-violet-50 text-violet-700 ring-violet-600/20",
  technician: "bg-blue-50 text-blue-700 ring-blue-600/20",
  user: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

function formatDate(date?: string): string {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsedDate);
}

function getErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = error.response;

    if (
      typeof response === "object" &&
      response !== null &&
      "data" in response
    ) {
      const data = response.data;

      if (
        typeof data === "object" &&
        data !== null &&
        "message" in data &&
        typeof data.message === "string"
      ) {
        return data.message;
      }
    }
  }

  return "Something went wrong. Please try again.";
}

interface CreateUserFormProps {
  onClose: () => void;
  onCreate: (data: CreateUserData) => Promise<void>;
}

function CreateUserForm({ onClose, onCreate }: CreateUserFormProps) {
  const [form, setForm] = useState<CreateUserData>({
    name: "",
    email: "",
    password: "",
    role: "user",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  function updateField<K extends keyof CreateUserData>(
    field: K,
    value: CreateUserData[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await onCreate({
        ...form,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
      });
    } catch (submissionError) {
      setError(getErrorMessage(submissionError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
      <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Create user
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Add a new account to your DevDesk workspace.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close form"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="user-name" className="mb-1.5 block text-sm font-medium text-slate-700">
              Full name
            </label>
            <input
              id="user-name"
              type="text"
              required
              maxLength={100}
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="e.g. Alex Morgan"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label htmlFor="user-email" className="mb-1.5 block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              id="user-email"
              type="email"
              required
              maxLength={150}
              value={form.email}
              onChange={(event) => updateField("email", event.target.value)}
              placeholder="alex@company.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label htmlFor="user-password" className="mb-1.5 block text-sm font-medium text-slate-700">
              Temporary password
            </label>
            <input
              id="user-password"
              type="password"
              required
              minLength={12}
              value={form.password}
              onChange={(event) => updateField("password", event.target.value)}
              placeholder="At least 12 characters"
              autoComplete="new-password"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
            <p className="mt-1 text-xs text-slate-400">
              The password must contain at least 12 characters.
            </p>
          </div>

          <div>
            <label htmlFor="user-role" className="mb-1.5 block text-sm font-medium text-slate-700">
              Account role
            </label>
            <select
              id="user-role"
              value={form.role}
              onChange={(event) => updateField("role", event.target.value as UserRole)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="user">User</option>
              <option value="technician">Technician</option>
              <option value="admin">Administrator</option>
            </select>
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <UserPlus size={17} />
              )}
              {isSubmitting ? "Creating..." : "Create user"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const { user: currentUser } = useAuth();

  const [params, setParams] = useSearchParams();

  // Filtros y página guardados en la URL.
  const page = readPage(params);
  const limit = readLimit(params);
  const roleFilter = readOption(params, "role", ROLES);
  const statusFilter = readOption(params, "status", STATUSES);
  const urlSearch = readText(params, "search");

  const update = useCallback(
    (changes: Record<string, string | number | undefined>) => {
      setParams((current) => withParams(current, changes, DEFAULTS), { replace: true });
    },
    [setParams],
  );

  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [summary, setSummary] = useState<UserSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [searchInput, setSearchInput] = useState(urlSearch);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [pendingRoleChange, setPendingRoleChange] = useState<{
    user: User;
    role: UserRole;
  } | null>(null);
  const [pendingStatusChange, setPendingStatusChange] = useState<User | null>(null);
  // Cambia para volver a pedir la página actual (botón Refresh, alta de usuario).
  const [reloadKey, setReloadKey] = useState(0);

  // La búsqueda llega a la URL cuando el usuario deja de tipear.
  const debouncedSearch = useDebouncedValue(searchInput.trim());

  useEffect(() => {
    if (debouncedSearch !== urlSearch) {
      update({ search: debouncedSearch });
    }
    // Solo reacciona a lo que el usuario escribió.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const query = useMemo<UserQuery>(() => ({
    page,
    limit,
    search: urlSearch || undefined,
    role: roleFilter,
    status: statusFilter,
  }), [page, limit, urlSearch, roleFilter, statusFilter]);

  useEffect(() => {
    let active = true;

    getUsers(query)
      .then((result) => {
        if (!active) return;
        setPageError("");
        setUsers(result.data);
        setPagination(result.pagination);
        setSummary(result.summary);

        // Si la página ya no existe (por ejemplo, tras filtrar), ir a la última.
        if (result.pagination.totalPages > 0 && query.page > result.pagination.totalPages) {
          update({ page: result.pagination.totalPages });
        }
      })
      .catch((error: unknown) => {
        if (active) setPageError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      });

    return () => {
      active = false;
    };
  }, [query, reloadKey, update]);

  const loadUsers = useCallback((showLoader = true) => {
    if (showLoader) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    setReloadKey((key) => key + 1);
  }, []);

  const statistics = summary ?? {
    total: 0,
    admins: 0,
    technicians: 0,
    active: 0,
    inactive: 0,
  };

  const hasFilters = Boolean(urlSearch || roleFilter || statusFilter);

  async function handleCreateUser(data: CreateUserData): Promise<void> {
    await createUser(data);

    // Volver a la primera página (sin filtros) para ver la cuenta nueva y
    // los totales actualizados.
    setSearchInput("");
    setParams(withParams(new URLSearchParams(), { limit }, DEFAULTS), { replace: true });
    loadUsers(false);
    setShowCreateForm(false);
    setSuccessMessage("User created successfully.");
  }

  async function handleRoleChange(userId: string, role: UserRole) {
    const targetUser = users.find((item) => item.id === userId);

    if (!targetUser || targetUser.role === role) {
      setPendingRoleChange(null);
      return;
    }

    if (
      String(currentUser?.id) === String(userId) &&
      role !== "admin"
    ) {
      setPageError("You cannot change your own administrator role.");
      setPendingRoleChange(null);
      return;
    }

    setUpdatingUserId(userId);
    setPageError("");
    setSuccessMessage("");

    try {
      const updatedUser = await updateUserRole(userId, role);

      setUsers((current) =>
        current.map((item) =>
          item.id === userId ? updatedUser : item,
        ),
      );

      setSuccessMessage(`${updatedUser.name}'s role was updated.`);
      loadUsers(false);
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setUpdatingUserId(null);
      setPendingRoleChange(null);
    }
  }

  async function handleStatusChange(targetUser: User) {
    const isCurrentUser =
      String(currentUser?.id) === String(targetUser.id);

    if (isCurrentUser) {
      setPageError("You cannot deactivate your own account.");
      setPendingStatusChange(null);
      return;
    }

    const nextStatus = !targetUser.is_active;
    const action = nextStatus ? "reactivate" : "deactivate";

    setUpdatingUserId(targetUser.id);
    setPageError("");
    setSuccessMessage("");

    try {
      const updatedUser = await updateUserStatus(
        targetUser.id,
        nextStatus,
      );

      setUsers((current) =>
        current.map((item) =>
          item.id === targetUser.id ? updatedUser : item,
        ),
      );

      setSuccessMessage(
        `${updatedUser.name}'s account was ${action}d successfully.`,
      );
      loadUsers(false);
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setUpdatingUserId(null);
      setPendingStatusChange(null);
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            User management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage accounts, permissions and workspace access.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <UserPlus size={18} />
          Add user
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          {
            label: "Total users",
            value: statistics.total,
            icon: Users,
            style: "bg-blue-50 text-blue-600",
          },
          {
            label: "Active accounts",
            value: statistics.active,
            icon: UserCheck,
            style: "bg-emerald-50 text-emerald-600",
          },
          {
            label: "Inactive accounts",
            value: statistics.inactive,
            icon: UserX,
            style: "bg-red-50 text-red-600",
          },
          {
            label: "Administrators",
            value: statistics.admins,
            icon: ShieldCheck,
            style: "bg-violet-50 text-violet-600",
          },
          {
            label: "Technicians",
            value: statistics.technicians,
            icon: Wrench,
            style: "bg-blue-50 text-blue-600",
          },
        ].map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {stat.label}
                </p>
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${stat.style}`}>
                  <Icon size={20} />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                {isLoading ? "—" : stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {pageError && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span className="flex-1">{pageError}</span>
          <button
            type="button"
            onClick={() => setPageError("")}
            aria-label="Dismiss error"
            className="rounded p-1 hover:bg-red-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {successMessage && (
        <div role="status" className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={19} />
          <span className="flex-1">{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss success message"
            className="rounded p-1 hover:bg-emerald-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Workspace members
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {isLoading
                ? "Loading users..."
                : hasFilters
                  ? `${pagination?.totalItems ?? 0} matching of ${statistics.total} accounts`
                  : `${statistics.total} accounts`}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 sm:w-64">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                maxLength={100}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search users..."
                aria-label="Search users"
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <select
              value={roleFilter ?? ""}
              onChange={(event) => update({ role: event.target.value })}
              aria-label="Filter by role"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">All roles</option>
              <option value="admin">Administrators</option>
              <option value="technician">Technicians</option>
              <option value="user">Regular users</option>
            </select>

            <select
              value={statusFilter ?? ""}
              onChange={(event) => update({ status: event.target.value })}
              aria-label="Filter by status"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <button
              type="button"
              onClick={() => void loadUsers(false)}
              disabled={isRefreshing || isLoading}
              aria-label="Refresh users"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={16} className={isRefreshing ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Joined</th>
                <th className="px-5 py-3.5">Change role</th>
                <th className="px-5 py-3.5">Account access</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <LoaderCircle size={25} className="mx-auto animate-spin text-blue-600" />
                    <p className="mt-3 text-sm text-slate-500">
                      Loading workspace members...
                    </p>
                  </td>
                </tr>
              ) : pageError && users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center text-sm text-slate-500">
                    Unable to load users. Check your access and try again.
                    <button
                      type="button"
                      onClick={() => void loadUsers()}
                      className="ml-2 font-semibold text-blue-600 hover:text-blue-700"
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <Users size={26} className="mx-auto text-slate-300" />
                    <p className="mt-3 text-sm font-medium text-slate-700">
                      No users found
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Try changing your search or filter.
                    </p>
                  </td>
                </tr>
              ) : (
                users.map((item) => {
                  const isCurrentUser =
                    String(currentUser?.id) === String(item.id);
                  const isUpdating = updatingUserId === item.id;

                  return (
                    <tr
                      key={item.id}
                      className={`transition hover:bg-slate-50/70 ${!item.is_active ? "bg-slate-50/60" : ""}`}
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${item.is_active ? "bg-slate-100 text-slate-600" : "bg-slate-200 text-slate-400"}`}>
                            {getInitials(item.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className={`truncate text-sm font-semibold ${item.is_active ? "text-slate-900" : "text-slate-500"}`}>
                                {item.name}
                              </p>
                              {isCurrentUser && (
                                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-sm text-slate-500">
                              {item.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${roleStyles[item.role]}`}>
                          {roleLabels[item.role]}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${item.is_active ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${item.is_active ? "bg-emerald-500" : "bg-red-500"}`} />
                          {item.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500">
                        <span className="inline-flex items-center gap-2">
                          <CalendarDays size={15} className="text-slate-400" />
                          {formatDate(item.created_at)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <select
                          value={item.role}
                          disabled={isUpdating || isCurrentUser || !item.is_active}
                          onChange={(event) =>
                            setPendingRoleChange({
                              user: item,
                              role: event.target.value as UserRole,
                            })
                          }
                          aria-label={`Change role for ${item.name}`}
                          title={
                            isCurrentUser
                              ? "You cannot change your own administrator role"
                              : !item.is_active
                                ? "Reactivate this account to change its role"
                                : "Change user role"
                          }
                          className="cursor-pointer max-w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none transition hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                        >
                          <option value="user">User</option>
                          <option value="technician">Technician</option>
                          <option value="admin">Administrator</option>
                        </select>
                      </td>

                      <td className="px-5 py-4">
                        <button
                          type="button"
                          disabled={isUpdating || isCurrentUser}
                          onClick={() => setPendingStatusChange(item)}
                          title={
                            isCurrentUser
                              ? "You cannot deactivate your own account"
                              : item.is_active
                                ? "Deactivate account"
                                : "Reactivate account"
                          }
                          className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                            item.is_active
                              ? "border border-red-200 text-red-600 hover:bg-red-50"
                              : "border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          }`}
                        >
                          {isUpdating ? (
                            <LoaderCircle size={15} className="animate-spin" />
                          ) : item.is_active ? (
                            <UserX size={15} />
                          ) : (
                            <UserCheck size={15} />
                          )}
                          {item.is_active ? "Deactivate" : "Reactivate"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {pagination && (
          <PaginationControls
            pagination={pagination}
            itemLabel="users"
            disabled={isLoading || isRefreshing}
            onPageChange={(next) => update({ page: next })}
            onLimitChange={(next) => update({ limit: next })}
          />
        )}
      </div>

      {showCreateForm && (
        <CreateUserForm
          onClose={() => setShowCreateForm(false)}
          onCreate={handleCreateUser}
        />
      )}
      {pendingRoleChange && (
        <ConfirmDialog
          title="Change user role?"
          description={`Are you sure you want to change ${pendingRoleChange.user.name}'s role from ${roleLabels[pendingRoleChange.user.role]} to ${roleLabels[pendingRoleChange.role]}?`}
          confirmLabel="Change role"
          isLoading={updatingUserId === pendingRoleChange.user.id}
          loadingLabel="Changing role..."
          icon={<ShieldCheck size={22} />}
          onCancel={() => setPendingRoleChange(null)}
          onConfirm={() => void handleRoleChange(pendingRoleChange.user.id, pendingRoleChange.role)}
        />
      )}
      {pendingStatusChange && (
        <ConfirmDialog
          title={pendingStatusChange.is_active ? "Deactivate account?" : "Reactivate account?"}
          description={pendingStatusChange.is_active
            ? `Are you sure you want to deactivate ${pendingStatusChange.name}'s account? They will lose access immediately.`
            : `Are you sure you want to reactivate ${pendingStatusChange.name}'s account?`}
          confirmLabel={pendingStatusChange.is_active ? "Deactivate" : "Reactivate"}
          isLoading={updatingUserId === pendingStatusChange.id}
          loadingLabel={pendingStatusChange.is_active ? "Deactivating..." : "Reactivating..."}
          icon={pendingStatusChange.is_active ? <UserX size={22} /> : <UserCheck size={22} />}
          variant={pendingStatusChange.is_active ? "danger" : "primary"}
          onCancel={() => setPendingStatusChange(null)}
          onConfirm={() => void handleStatusChange(pendingStatusChange)}
        />
      )}
    </section>
  );
}
