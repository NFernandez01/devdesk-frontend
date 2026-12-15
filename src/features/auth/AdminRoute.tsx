import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "./useAuth";

/**
 * Pantallas solo para administradores. Es una comodidad de la interfaz:
 * la que decide es la API, que responde 403 a cualquier otro rol.
 */
export default function AdminRoute() {
  const { user } = useAuth();

  if (user?.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
