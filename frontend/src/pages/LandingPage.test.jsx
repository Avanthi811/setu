import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import LandingPage from './LandingPage.jsx';
import { api } from '../services/api.js';

describe('LandingPage SOS form', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requires at least name or phone with aria-describedby inline error', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Submit Emergency SOS/i }));

    const errorEl = screen.getByText(/Please provide at least a name or a contact phone number/i);
    expect(errorEl).toHaveAttribute('id', 'sos-contact-error');
    expect(screen.getByLabelText(/Name or Shelter/i)).toHaveAttribute('aria-describedby', 'sos-contact-error');
    expect(screen.getByLabelText(/Contact Phone/i)).toHaveAttribute('aria-describedby', 'sos-contact-error');
  });

  it('validates phone format loosely and clears fields after successful submission', async () => {
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({
      data: { data: { priorityScore: 72 } },
    });

    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    const phoneInput = screen.getByLabelText(/Contact Phone/i);
    fireEvent.change(phoneInput, { target: { value: 'abc!@#' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit Emergency SOS/i }));

    expect(screen.getByText(/Phone may only contain digits/i)).toHaveAttribute('id', 'sos-phone-error');
    expect(phoneInput).toHaveAttribute('aria-describedby', 'sos-phone-error');
    expect(postSpy).not.toHaveBeenCalled();

    fireEvent.change(phoneInput, { target: { value: '+91 98490-12345' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit Emergency SOS/i }));

    const statusEl = await screen.findByRole('status');
    expect(statusEl).toHaveAttribute('aria-live', 'polite');
    expect(statusEl).toHaveTextContent(/Priority Score: 72\/100/i);

    await waitFor(() => {
      expect(screen.getByLabelText(/Contact Phone/i)).toHaveValue('');
      expect(screen.getByLabelText(/Name or Shelter/i)).toHaveValue('');
    });
  });
});
