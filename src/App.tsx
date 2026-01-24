import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppProvider } from "@/context/AppContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { InstallAppPrompt } from "@/components/InstallAppPrompt";
import UserHome from "./pages/user/UserHome";
import ProviderDashboard from "./pages/provider/ProviderDashboard";
import AdminDashboard from "./pages/admin/AdminDashboard";
import LoginPage from "./pages/LoginPage";
import NotFound from "./pages/NotFound";
import SettingsPage from "./pages/SettingsPage";
import SupportPage from "./pages/SupportPage";
import ProviderOnboarding from "./pages/provider/ProviderOnboarding";
import RoleSelection from "./pages/RoleSelection";
import PlaceholderPage from "./pages/PlaceholderPage";

const queryClient = new QueryClient();

// Protected Route wrapper - redirects to login if not authenticated
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />; // Redirect to login if not logged in
  }

  return <>{children}</>;
}

// PublicRoute is no longer needed with the new routing structure
// function PublicRoute({ children }: { children: React.ReactNode }) {
//   const { user, isLoading } = useAuth();
//   const { userRole } = useApp(); // Get stored role to know where to redirect

//   if (isLoading) {
//     return null;
//   }

//   if (user) {
//     // Redirect based on role
//     if (userRole === 'provider') return <Navigate to="/provider/dashboard" replace />;
//     if (userRole === 'admin') return <Navigate to="/admin" replace />;
//     return <Navigate to="/user/home" replace />;
//   }

//   return <>{children}</>;
// }

const AppRoutes = () => (
  <Routes>
    {/* Public Routes - Accessible only if NOT logged in */}
    <Route path="/" element={<Navigate to="/login" replace />} />
    <Route path="/login" element={<LoginPage />} />

    {/* Protected Routes - Accessible only if logged in */}
    <Route path="/user/home" element={<ProtectedRoute><UserHome /></ProtectedRoute>} />

    <Route path="/provider/onboarding" element={<ProtectedRoute><ProviderOnboarding /></ProtectedRoute>} />

    <Route path="/provider/dashboard" element={
      <ProtectedRoute>
        <ProviderDashboard />
      </ProtectedRoute>
    } />
    <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />

    {/* Placeholder Routes for Sidebar Menu */}
    <Route path="/history" element={<ProtectedRoute><PlaceholderPage title="History" /></ProtectedRoute>} />
    <Route path="/profile" element={<ProtectedRoute><PlaceholderPage title="Profile" /></ProtectedRoute>} />
    <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
    <Route path="/support" element={<ProtectedRoute><SupportPage /></ProtectedRoute>} />

    {/* Role Selection Route */}
    <Route path="/role-selection" element={<ProtectedRoute><RoleSelection /></ProtectedRoute>} />

    {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
    <Route path="*" element={<NotFound />} />
  </Routes>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <AppProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <AppRoutes />
            {/* Global Install Prompt */}
            <InstallAppPrompt />
          </BrowserRouter>
        </TooltipProvider>
      </AppProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
