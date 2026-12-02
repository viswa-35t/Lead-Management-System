import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import AddLeadPage from './pages/AddLeadPage';
import AllLeadsPage from './pages/AllLeadsPage';
import LeadDetailsPage from './pages/LeadDetailsPage';
import LeadAssignmentPage from './pages/LeadAssignmentPage';
import ReportsAnalyticsPage from './pages/ReportsAnalyticsPage';
import UserManagementPage from './pages/UserManagementPage';

function ProtectedShell({ children, adminOnly = false }) {
  return (
    <ProtectedRoute adminOnly={adminOnly}>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedShell>
                  <DashboardPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/leads/new"
              element={
                <ProtectedShell>
                  <AddLeadPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/leads"
              element={
                <ProtectedShell>
                  <AllLeadsPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/leads/:id"
              element={
                <ProtectedShell>
                  <LeadDetailsPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/assignments"
              element={
                <ProtectedShell>
                  <LeadAssignmentPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/reports"
              element={
                <ProtectedShell>
                  <ReportsAnalyticsPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedShell adminOnly>
                  <UserManagementPage />
                </ProtectedShell>
              }
            />

            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
