import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';
import { useAuthStore } from './store/authStore.js';

describe('App shell & Landing page', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, initialized: true, loading: false, error: null });
  });

  it('renders Setu heading, public SOS form, landmarks, and passes axe', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Setu' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Public Emergency SOS Request/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /skip to content/i })).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
