import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import HomePage from '@/pages/HomePage';
import PlaceholderPage from '@/pages/PlaceholderPage';
import AdminReportsPage from '@/pages/AdminReportsPage';
import AdminEnquiriesPage from '@/pages/AdminEnquiriesPage';
import AdminTestimonialsPage from '@/pages/AdminTestimonialsPage';
import AdminTransformationsPage from '@/pages/AdminTransformationsPage';
import AdminSettingsPage from '@/pages/AdminSettingsPage';
import LoginPage from '@/pages/LoginPage';
import SignupPage from '@/pages/SignupPage';
import TodaysDietPage from '@/pages/TodaysDietPage';
import DietHistoryPage from '@/pages/DietHistoryPage';
import ChartsPage from '@/pages/ChartsPage';
import ProgressPage from '@/pages/ProgressPage';
import VideosPage from '@/pages/VideosPage';
import PlansPage from '@/pages/PlansPage';
import AdminDashboardPage from '@/pages/AdminDashboardPage';
import AdminCustomersPage from '@/pages/AdminCustomersPage';
import AdminFoodsPage from '@/pages/AdminFoodsPage';
import AdminVideosManagePage from '@/pages/AdminVideosManagePage';
import AdminCustomerDetailPage from '@/pages/AdminCustomerDetailPage';
import RequireAuth from '@/components/RequireAuth';
import { AuthProvider } from '@/lib/authContext';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            {['services', 'videos', 'testimonials', 'contact'].map((id) => (
              <Route key={id} path={`/${id}`} element={<Navigate to={`/#${id}`} replace />} />
            ))}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route
              path="/diet"
              element={
                <RequireAuth>
                  <TodaysDietPage />
                </RequireAuth>
              }
            />
            <Route
              path="/diet/history"
              element={
                <RequireAuth>
                  <DietHistoryPage />
                </RequireAuth>
              }
            />
            <Route
              path="/diet/charts"
              element={
                <RequireAuth>
                  <ChartsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/progress"
              element={
                <RequireAuth>
                  <ProgressPage />
                </RequireAuth>
              }
            />
            <Route
              path="/videos-library"
              element={
                <RequireAuth>
                  <VideosPage />
                </RequireAuth>
              }
            />
            <Route
              path="/plans"
              element={
                <RequireAuth>
                  <PlansPage />
                </RequireAuth>
              }
            />
            <Route path="/member" element={<Navigate to="/diet" replace />} />
            <Route
              path="/admin"
              element={
                <RequireAuth admin>
                  <AdminDashboardPage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/customers"
              element={
                <RequireAuth admin>
                  <AdminCustomersPage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/customers/:id"
              element={
                <RequireAuth admin>
                  <AdminCustomerDetailPage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/videos"
              element={
                <RequireAuth admin>
                  <AdminVideosManagePage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/foods"
              element={
                <RequireAuth admin>
                  <AdminFoodsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <RequireAuth admin>
                  <AdminReportsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/enquiries"
              element={
                <RequireAuth admin>
                  <AdminEnquiriesPage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/testimonials"
              element={
                <RequireAuth admin>
                  <AdminTestimonialsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/transformations"
              element={
                <RequireAuth admin>
                  <AdminTransformationsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <RequireAuth admin>
                  <AdminSettingsPage />
                </RequireAuth>
              }
            />
            <Route path="*" element={<PlaceholderPage title="Page not found" />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
