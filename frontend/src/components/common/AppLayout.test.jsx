import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';
import { AppLayout } from './AppLayout.jsx';

describe('AppLayout i18n', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, initialized: true, loading: false });
  });

  it('switches UI language between EN, TE, and HI and passes axe', async () => {
    const { container } = render(
      <MemoryRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<div>Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    const select = screen.getByLabelText('Language');
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();

    fireEvent.change(select, { target: { value: 'te' } });
    expect(screen.getByRole('link', { name: 'సైన్ ఇన్' })).toBeInTheDocument();

    fireEvent.change(select, { target: { value: 'hi' } });
    expect(screen.getByRole('link', { name: 'साइन इन' })).toBeInTheDocument();

    fireEvent.change(select, { target: { value: 'en' } });
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
