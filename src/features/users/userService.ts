import api from "../../lib/api";
import type { PaginatedResult, Pagination } from "../../types/pagination";
import type { User, UserRole } from "../../types/user";

export interface UserSummary {
  total: number;
  admins: number;
  technicians: number;
  active: number;
  inactive: number;
}

interface UserListResponse {
  success: boolean;
  data: User[];
  pagination: Pagination;
  summary: UserSummary;
}

interface UserResponse {
  success: boolean;
  data: User;
}

export interface CreateUserData {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface UserQuery {
  page: number;
  limit: number;
  search?: string;
  role?: UserRole;
  status?: "active" | "inactive";
}

export interface UserPage extends PaginatedResult<User> {
  summary: UserSummary;
}

/**
 * Una página de usuarios, filtrada por la API. "summary" trae los totales
 * de todas las cuentas para las tarjetas de arriba.
 */
export async function getUsers(query: UserQuery): Promise<UserPage> {
  const params: Record<string, string | number> = { page: query.page, limit: query.limit };

  if (query.search) params.search = query.search;
  if (query.role) params.role = query.role;
  if (query.status) params.status = query.status;

  const response = await api.get<UserListResponse>("/users", { params });

  return {
    data: response.data.data,
    pagination: response.data.pagination,
    summary: response.data.summary,
  };
}

export async function createUser(
  data: CreateUserData,
): Promise<User> {
  const response = await api.post<UserResponse>("/users", data);

  return response.data.data;
}

export async function updateUserRole(
  userId: string,
  role: UserRole,
): Promise<User> {
  const response = await api.patch<UserResponse>(
    `/users/${userId}/role`,
    { role },
  );

  return response.data.data;
}

export async function updateUserStatus(
  userId: string,
  isActive: boolean,
): Promise<User> {
  const response = await api.patch<UserResponse>(
    `/users/${userId}/status`,
    { is_active: isActive },
  );

  return response.data.data;
}
