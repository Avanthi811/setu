import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { vi } from 'vitest';
import { api } from '../services/api.js';
import FleetPage from './FleetPage.jsx';
import InventoryPage from './InventoryPage.jsx';
import NeedsTriagePage from './NeedsTriagePage.jsx';
import SimulatorPage from './SimulatorPage.jsx';
import SupplierPortalPage from './SupplierPortalPage.jsx';

describe('Phase 7 Accessibility Audit (jest-axe)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('InventoryPage passes jest-axe', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        data: [
          {
            _id: 'i1',
            name: 'Insulin Vial',
            category: 'medicine',
            quantity: 25,
            unit: 'vials',
            coldChain: true,
            currentTempC: 4.1,
            maxTempC: 8,
            supplierId: { name: 'MedSupply Hub' },
          },
        ],
      },
    });
    const { container } = render(<InventoryPage />);
    expect(await screen.findByText('Insulin Vial')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('FleetPage passes jest-axe', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        data: [
          {
            _id: 'v1',
            code: 'TRK-01',
            type: 'truck',
            capacityKg: 3000,
            status: 'available',
            speedKmh: 0,
            currentLocation: { coordinates: [78.486, 17.385] },
          },
        ],
      },
    });
    const { container } = render(<FleetPage />);
    expect(await screen.findByText('TRK-01')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('NeedsTriagePage passes jest-axe', async () => {
    vi.spyOn(api, 'get')
      .mockResolvedValueOnce({
        data: {
          data: [
            {
              _id: 'n1',
              requesterName: 'Musi Camp',
              peopleCount: 50,
              priorityScore: 85,
              status: 'triaged',
              zoneId: 'z1',
              items: [{ name: 'Water', quantity: 20 }],
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        data: {
          data: [{ _id: 'z1', name: 'Musi River Basin', riskLevel: 'critical', floodDepthCm: 110 }],
        },
      });
    const { container } = render(<NeedsTriagePage />);
    expect(await screen.findByText('Musi Camp')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('SimulatorPage passes jest-axe', async () => {
    const { container } = render(<SimulatorPage />);
    expect(screen.getByRole('heading', { name: /What-If Crisis Simulator/i })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('SupplierPortalPage passes jest-axe', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        data: [
          {
            _id: 's1',
            name: 'Deccan Relief Depot',
            address: 'Hyderabad, Telangana',
            isOnline: true,
          },
        ],
      },
    });
    const { container } = render(<SupplierPortalPage />);
    expect(await screen.findByText('Deccan Relief Depot')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
