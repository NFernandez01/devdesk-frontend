import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "./useAuth";

/**
 * Pantallas de soporte (administradores y técnicos). Como AdminRoute, es una
 * comodidad de la interfaz: la API responde 403 a cualquier otro rol.
 */
export default function StaffRoute() {
  const { user } = useAuth();

  if (user?.role !== "admin" && user?.role !== "technician") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
