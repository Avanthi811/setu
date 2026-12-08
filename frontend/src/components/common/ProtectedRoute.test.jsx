import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute.jsx';
import { useAuthStore } from '../../store/authStore.js';

describe('ProtectedRoute', () => {
  it('redirects unauthenticated users to /auth', () => {
    useAuthStore.setState({ user: null, initialized: true, loading: false });
    render(
      <MemoryRouter initialEntries={['/command']}>
        <Routes>
          <Route path="/auth" element={<div>Auth Screen</div>} />
          <Route
            path="/command"
            element={
              <ProtectedRoute allowedRoles={['coordinator']}>
                <div>Secret Command</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Auth Screen')).toBeInTheDocument();
  });

  it('shows Access Denied when role is not allowed', () => {
    useAuthStore.setState({
      user: { id: '1', name: 'Citizen', role: 'citizen' },
      initialized: true,
      loading: false,
    });
    render(
      <MemoryRouter>
        <ProtectedRoute allowedRoles={['coordinator']}>
          <div>Secret Command</div>
        </ProtectedRoute>
      </MemoryRouter>
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/Access Denied/i);
  });

  it('renders children for authorized role', () => {
    useAuthStore.setState({
      user: { id: '2', name: 'Coord', role: 'coordinator' },
      initialized: true,
      loading: false,
    });
    render(
      <MemoryRouter>
        <ProtectedRoute allowedRoles={['coordinator']}>
          <div>Authorized Command</div>
        </ProtectedRoute>
      </MemoryRouter>
    );

    expect(screen.getByText('Authorized Command')).toBeInTheDocument();
  });
});
