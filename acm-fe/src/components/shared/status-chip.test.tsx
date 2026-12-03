import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusChip } from './status-chip';

describe('StatusChip', () => {
  it('renders the default label for within-band status', () => {
    render(<StatusChip status="within-band" />);
    expect(screen.getByText('Within band')).toBeInTheDocument();
  });

  it('renders the default label for below-band and above-band statuses', () => {
    const { rerender } = render(<StatusChip status="below-band" />);
    expect(screen.getByText('Below band')).toBeInTheDocument();

    rerender(<StatusChip status="above-band" />);
    expect(screen.getByText('Above band')).toBeInTheDocument();
  });

  it('renders a custom label when provided', () => {
    render(<StatusChip status="active" label="Payroll Active" />);
    expect(screen.getByText('Payroll Active')).toBeInTheDocument();
  });
});
