import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { MemoryRouter } from 'react-router-dom';
import AuthPage from './AuthPage.jsx';
import { useAuthStore } from '../store/authStore.js';

describe('AuthPage', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, initialized: true, loading: false, error: null });
  });

  it('renders accessible login form and toggles to registration mode', async () => {
    const { container } = render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();

    fireEvent.click(screen.getByRole('button', { name: /Need an account\?/i }));
    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Role/i)).toBeInTheDocument();
  });
});
