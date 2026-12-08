import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/common/AppLayout.jsx';
import { LoadingState } from './components/common/LoadingState.jsx';
import { ProtectedRoute } from './components/common/ProtectedRoute.jsx';
import { useAuthStore } from './store/authStore.js';

const LandingPage = lazy(() => import('./pages/LandingPage.jsx'));
const AuthPage = lazy(() => import('./pages/AuthPage.jsx'));
const CommandCenterPage = lazy(() => import('./pages/CommandCenterPage.jsx'));
const InventoryPage = lazy(() =>
  import('./pages/PlaceholderPages.jsx').then((m) => ({ default: m.InventoryPage }))
);
const OrdersPage = lazy(() =>
  import('./pages/PlaceholderPages.jsx').then((m) => ({ default: m.OrdersPage }))
);
const FleetPage = lazy(() =>
  import('./pages/PlaceholderPages.jsx').then((m) => ({ default: m.FleetPage }))
);
const NeedsTriagePage = lazy(() =>
  import('./pages/PlaceholderPages.jsx').then((m) => ({ default: m.NeedsTriagePage }))
);
const SimulatorPage = lazy(() =>
  import('./pages/PlaceholderPages.jsx').then((m) => ({ default: m.SimulatorPage }))
);
const AuditLogPage = lazy(() =>
  import('./pages/PlaceholderPages.jsx').then((m) => ({ default: m.AuditLogPage }))
);
const EquityPage = lazy(() =>
  import('./pages/PlaceholderPages.jsx').then((m) => ({ default: m.EquityPage }))
);
const DriverPwaPage = lazy(() =>
  import('./pages/PlaceholderPages.jsx').then((m) => ({ default: m.DriverPwaPage }))
);
const SupplierPortalPage = lazy(() =>
  import('./pages/PlaceholderPages.jsx').then((m) => ({ default: m.SupplierPortalPage }))
);

function App() {
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const initialized = useAuthStore((s) => s.initialized);

  useEffect(() => {
    if (!initialized) {
      fetchMe();
    }
  }, [fetchMe, initialized]);

  return (
    <Suspense fallback={<LoadingState label="Loading module..." />}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/command"
            element={
              <ProtectedRoute allowedRoles={['admin', 'coordinator']}>
                <CommandCenterPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/needs"
            element={
              <ProtectedRoute allowedRoles={['admin', 'coordinator', 'citizen']}>
                <NeedsTriagePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/inventory"
            element={
              <ProtectedRoute allowedRoles={['admin', 'coordinator', 'supplier']}>
                <InventoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute allowedRoles={['admin', 'coordinator']}>
                <OrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/fleet"
            element={
              <ProtectedRoute allowedRoles={['admin', 'coordinator']}>
                <FleetPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/simulator"
            element={
              <ProtectedRoute allowedRoles={['admin', 'coordinator']}>
                <SimulatorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/audit"
            element={
              <ProtectedRoute allowedRoles={['admin', 'coordinator']}>
                <AuditLogPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/equity"
            element={
              <ProtectedRoute allowedRoles={['admin', 'coordinator']}>
                <EquityPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/driver"
            element={
              <ProtectedRoute allowedRoles={['driver', 'admin']}>
                <DriverPwaPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier"
            element={
              <ProtectedRoute allowedRoles={['supplier', 'admin']}>
                <SupplierPortalPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;
