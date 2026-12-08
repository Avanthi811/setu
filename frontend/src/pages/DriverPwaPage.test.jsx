import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { vi } from 'vitest';
import { api } from '../services/api.js';
import { clearPodQueue, getQueuedPods } from '../services/offlineQueue.js';
import DriverPwaPage from './DriverPwaPage.jsx';

describe('DriverPwaPage', () => {
  beforeEach(() => {
    clearPodQueue();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
  });

  it('queues PoD offline when navigator.onLine is false and passes axe', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        data: [
          {
            _id: 'del1',
            status: 'in_transit',
            etaMinutes: 15,
            routeRiskScore: 10,
            vehicleId: { code: 'TRK-02' },
          },
        ],
      },
    });

    const { container } = render(<DriverPwaPage />);

    expect(await screen.findByText(/Vehicle: TRK-02/i)).toBeInTheDocument();

    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    fireEvent.change(screen.getByLabelText(/Recipient Name/i), {
      target: { value: 'Camp Lead' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Complete Delivery/i }));

    expect(await screen.findByRole('status')).toHaveTextContent(/Offline: Proof of Delivery queued/i);
    expect(getQueuedPods()).toHaveLength(1);

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
