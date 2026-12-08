import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { vi } from 'vitest';
import { api } from '../services/api.js';
import OrdersPage from './OrdersPage.jsx';

describe('OrdersPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders pending_approval order, triggers approve, and passes axe', async () => {
    vi.spyOn(api, 'get')
      .mockResolvedValueOnce({
        data: {
          data: [
            {
              _id: 'ord1',
              status: 'pending_approval',
              totalCostInr: 55500,
              supplierId: { name: 'Secunderabad Yard' },
              zoneId: { name: 'Secunderabad Lowlands' },
              items: [{ name: 'Generator', quantity: 3 }],
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        data: {
          data: [
            {
              _id: 'ord1',
              status: 'approved',
              totalCostInr: 55500,
              supplierId: { name: 'Secunderabad Yard' },
              zoneId: { name: 'Secunderabad Lowlands' },
              items: [{ name: 'Generator', quantity: 3 }],
            },
          ],
        },
      });
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({ data: { success: true } });

    const { container } = render(<OrdersPage />);

    expect(await screen.findByText('Secunderabad Yard')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));

    expect(postSpy).toHaveBeenCalledWith('/orders/ord1/approve', {});
    expect(await screen.findByText('approved')).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
