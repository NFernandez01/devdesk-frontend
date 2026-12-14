import api from "../../lib/api";
import type { User, UserRole } from "../../types/user";

interface UserListResponse {
  success: boolean;
  data: User[];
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

export async function getUsers(): Promise<User[]> {
  const response = await api.get<UserListResponse>("/users");

  return response.data.data;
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