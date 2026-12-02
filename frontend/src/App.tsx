import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import Login from "./pages/Login.tsx";
import Dashboard from "./pages/Dashboard.tsx";
import Patients from "./pages/Patients.tsx";
import Reports from "./pages/Reports.tsx";
import DoctorProfile from "./pages/DoctorProfile.tsx";
import Schedule from "./pages/Schedule.tsx";
import PatientPortal from "./pages/PatientPortal.tsx";
import NurseWard from "./pages/NurseWard.tsx";
import AdminDashboard from "./pages/AdminDashboard.tsx";
import { AuthProvider } from "./context/AuthContext.tsx";
import ProtectedRoute from "./components/ProtectedRoute.tsx";
import Navbar from "./components/Navbar.tsx";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Navbar />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />

            {/* Doctor Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={["doctor", "admin"]}>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patients"
              element={
                <ProtectedRoute allowedRoles={["doctor", "nurse", "admin"]}>
                  <Patients />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <ProtectedRoute allowedRoles={["doctor", "nurse", "admin"]}>
                  <Reports />
                </ProtectedRoute>
              }
            />
            <Route
              path="/schedule"
              element={
                <ProtectedRoute allowedRoles={["doctor", "nurse", "admin"]}>
                  <Schedule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <DoctorProfile />
                </ProtectedRoute>
              }
            />

            {/* Patient Portal */}
            <Route
              path="/portal"
              element={
                <ProtectedRoute allowedRoles={["patient", "admin"]}>
                  <PatientPortal />
                </ProtectedRoute>
              }
            />

            {/* Nurse & Ward Floor */}
            <Route
              path="/ward"
              element={
                <ProtectedRoute allowedRoles={["nurse", "admin", "doctor"]}>
                  <NurseWard />
                </ProtectedRoute>
              }
            />

            {/* Admin Command Center */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* 404 Catch-All */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
