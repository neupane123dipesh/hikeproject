import { lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastProvider } from './components/Toast';
import { AuthProvider } from './hooks/AuthProvider';
import { ThemeProvider } from './hooks/ThemeProvider';

const HomePage = lazy(() => import('./pages/HomePage'));
const RoutesPage = lazy(() => import('./pages/RoutesPage'));
const RouteDetailsPage = lazy(() => import('./pages/RouteDetailsPage'));
const TrekModePage = lazy(() => import('./pages/TrekModePage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const CreateTrailPage = lazy(() => import('./pages/CreateTrailPage'));
const EditTrailPage = lazy(() => import('./pages/EditTrailPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              <Route element={<MainLayout />}>
                <Route index element={<HomePage />} />
                <Route path="routes" element={<RoutesPage />} />
                <Route path="routes/:routeId" element={<RouteDetailsPage />} />
                <Route
                  path="routes/:routeId/trek"
                  element={
                    <ProtectedRoute>
                      <TrekModePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="routes/:routeId/edit"
                  element={
                    <ProtectedRoute>
                      <EditTrailPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="login" element={<LoginPage />} />
                <Route path="register" element={<RegisterPage />} />
                <Route
                  path="dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="create-trail"
                  element={
                    <ProtectedRoute>
                      <CreateTrailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
