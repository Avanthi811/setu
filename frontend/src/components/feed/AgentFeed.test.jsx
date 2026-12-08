import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { AgentFeed } from './AgentFeed.jsx';

describe('AgentFeed', () => {
  it('renders live agent decisions in an aria-live region and passes axe', async () => {
    const logs = [
      {
        _id: '1',
        agent: 'RoutePlanner',
        action: 'AUTO_REROUTE',
        reasoning: 'Avoided flooded Musi bridge.',
        timestamp: '2026-12-08T10:00:00.000Z',
      },
    ];

    const { container } = render(<AgentFeed logs={logs} />);

    expect(screen.getByText('RoutePlanner')).toBeInTheDocument();
    expect(screen.getByText('Avoided flooded Musi bridge.')).toBeInTheDocument();
    expect(container.querySelector('[aria-live="polite"]')).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
