import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import App from './App.jsx';

describe('App shell', () => {
  it('renders Setu heading, tagline, and accessible landmarks', async () => {
    const { container } = render(<App />);

    expect(screen.getByRole('heading', { name: 'Setu' })).toBeInTheDocument();
    expect(
      screen.getByText(/Bridging supply and need, autonomously\./i, { selector: 'p' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /skip to content/i })).toHaveAttribute(
      'href',
      '#main-content'
    );
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
