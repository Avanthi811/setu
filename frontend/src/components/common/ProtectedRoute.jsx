import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';
import { LoadingState } from './LoadingState.jsx';

/**
 * Guards routes by authentication and optional allowed RBAC roles.
 */
export function ProtectedRoute({ allowedRoles, children }) {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const loading = useAuthStore((s) => s.loading);

  if (!initialized && loading) {
    return <LoadingState label="Checking session..." />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <section role="alert" className="mx-auto max-w-xl rounded-lg border border-red-500/40 bg-[#0b1430] p-6 text-slate-200">
        <h1 className="text-xl font-semibold text-white">Access Denied</h1>
        <p className="mt-2 text-sm text-slate-300">
          Your role ({user.role}) does not have permission to view this page.
        </p>
      </section>
    );
  }

  return children;
}
