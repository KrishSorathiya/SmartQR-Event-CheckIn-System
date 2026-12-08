import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { EnrollPage } from '@/pages/EnrollPage';
import { OrganizerDashboardPage } from '@/pages/organizer/OrganizerDashboardPage';
import { OrganizerEventDetailPage } from '@/pages/organizer/OrganizerEventDetailPage';
import { OrganizerProfilePage } from '@/pages/organizer/OrganizerProfilePage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminOrganizersPage } from '@/pages/admin/AdminOrganizersPage';
import { AdminEventsPage } from '@/pages/admin/AdminEventsPage';
import { AdminEventDetailPage } from '@/pages/admin/AdminEventDetailPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

const OrganizerScannerPage = lazy(() =>
  import('@/pages/organizer/OrganizerScannerPage').then((m) => ({
    default: m.OrganizerScannerPage,
  })),
);

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-subtle">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
        <span>Loading view...</span>
      </div>
    </div>
  );
}

export function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/enroll" element={<EnrollPage />} />
      <Route path="/enroll/:eventId" element={<EnrollPage />} />
      {/* Legacy static HTML route aliases */}
      <Route path="/enroll.html" element={<EnrollPage />} />
      <Route path="/admin-login.html" element={<Navigate to="/login" replace />} />
      <Route path="/admin_register.html" element={<Navigate to="/register" replace />} />

      {/* Organizer Routes */}
      <Route
        path="/organizer"
        element={
          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER']}>
            <OrganizerDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/organizer/events/:eventId"
        element={
          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER']}>
            <OrganizerEventDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/organizer/scanner"
        element={
          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER']}>
            <Suspense fallback={<RouteLoadingFallback />}>
              <OrganizerScannerPage />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route
        path="/organizer/profile"
        element={
          <ProtectedRoute allowedRoles={['ROLE_ORGANIZER']}>
            <OrganizerProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/organizers"
        element={
          <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
            <AdminOrganizersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events"
        element={
          <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
            <AdminEventsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events/:eventId"
        element={
          <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
            <AdminEventDetailPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
