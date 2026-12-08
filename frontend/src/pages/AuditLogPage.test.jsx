import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { vi } from 'vitest';
import { api } from '../services/api.js';
import AuditLogPage from './AuditLogPage.jsx';

describe('AuditLogPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders hash-chained logs, verifies chain integrity, and passes axe', async () => {
    vi.spyOn(api, 'get')
      .mockResolvedValueOnce({
        data: {
          data: [
            {
              _id: 'log1',
              agent: 'Orchestrator',
              action: 'DISPATCH_VEHICLE',
              reasoning: 'Assigned TRK-01 to water order.',
              hash: 'abc123',
              prevHash: 'GENESIS',
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        data: { data: { valid: true, totalEntries: 1 } },
      });

    const { container } = render(<AuditLogPage />);

    expect(await screen.findByText('Assigned TRK-01 to water order.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Verify chain integrity/i }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      /Chain integrity verified: 1 log entries intact/i
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
