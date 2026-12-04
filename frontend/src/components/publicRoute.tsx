import { useAppData } from "../context/AppContext";
import { Navigate, Outlet, useLocation } from "react-router-dom";

/** Only for signed-out users. After login, go back to where they were headed. */
export const useRedirectTarget = () => {
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  return from && from.startsWith("/") && !from.startsWith("/login") ? from : "/";
};

const PublicRoute = () => {
  const { isAuth, loading } = useAppData();
  const target = useRedirectTarget();

  if (loading) return null;

  return isAuth ? <Navigate to={target} replace /> : <Outlet />;
};

export default PublicRoute;
