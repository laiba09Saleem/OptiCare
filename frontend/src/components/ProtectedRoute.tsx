import { Navigate, useLocation } from "react-router-dom";
import { ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import { UserRole } from "@/services/authService";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground font-medium">
        Loading OptiCare Platform…
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Role validation
  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = (user.role || "patient").toLowerCase() as UserRole;
    if (!allowedRoles.includes(userRole) && userRole !== "admin") {
      // Redirect to their appropriate role dashboard
      if (userRole === "patient") return <Navigate to="/portal" replace />;
      if (userRole === "nurse") return <Navigate to="/ward" replace />;
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;
