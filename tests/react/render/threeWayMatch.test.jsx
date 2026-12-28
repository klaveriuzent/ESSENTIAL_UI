import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ThreeWayMatch from '@/components/ThreeWayMatch/ThreeWayMatch.tsx';

const ok = { key: 'a', item: 'Helmet', uom: 'pcs', po: { qty: 10, price: 100 }, gr: { qty: 10 }, invoice: { qty: 10, price: 100 } };
const pricey = { key: 'b', item: 'Toner', uom: 'pcs', po: { qty: 10, price: 1000 }, gr: { qty: 10 }, invoice: { qty: 10, price: 1010 } };
const wrong = { key: 'c', item: 'Chair', uom: 'pail', po: { qty: 12, price: 200 }, gr: { qty: 12 }, invoice: { qty: 10, price: 250 } };
const TOL = { pricePercent: 2 };

function Controlled({ lines = [ok, pricey, wrong], onAccept, onUnaccept }) {
  const [accepted, setAccepted] = useState([]);
  return (
    <ThreeWayMatch
      lines={lines}
      tolerance={TOL}
      acceptedKeys={accepted}
      onAccept={(key, ...rest) => {
        onAccept?.(key, ...rest);
        setAccepted((a) => [...a, key]);
      }}
      onUnaccept={(key, ...rest) => {
        onUnaccept?.(key, ...rest);
        setAccepted((a) => a.filter((k) => k !== key));
      }}
    />
  );
}

describe('ThreeWayMatch cells', () => {
  it('marks a differing cell with screen-reader text and shows the difference in numbers and percent', () => {
    render(<ThreeWayMatch lines={[ok, pricey, wrong]} tolerance={TOL} />);
    expect(screen.getAllByText(', within tolerance', { exact: false }).length).toBeGreaterThan(0);
    expect(screen.getAllByText(', beyond tolerance', { exact: false }).length).toBeGreaterThan(0);
    expect(screen.getByText('+10 (+1%)')).toBeInTheDocument(); // price of the toner
    expect(screen.getByText('−2 pail (−17%)')).toBeInTheDocument(); // billed qty of the chair
    expect(screen.getByText('+50 (+25%)')).toBeInTheDocument(); // price of the chair
  });
  it('shows the variance in percent on the total row', () => {
    const { container } = render(<ThreeWayMatch lines={[ok, wrong]} />);
    const foot = container.querySelector('tfoot');
    // invoice 2,500 + 1,000 against received 2,400 + 1,000
    expect(foot.textContent).toContain('+100');
    expect(foot.textContent).toContain('(+2.9%)');
  });
  it('names the table and its column groups', () => {
    const { container } = render(<ThreeWayMatch lines={[ok]} title="PO-1" onAccept={() => {}} />);
    expect(screen.getByRole('region', { name: 'PO-1' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('table', { name: 'PO-1' })).toBeInTheDocument();
    expect(container.querySelectorAll('th[scope="colgroup"]').length).toBe(2);
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument();
    expect(screen.getByText('Variance = invoice amount − received qty × PO price')).toBeInTheDocument();
  });
});

describe('ThreeWayMatch states', () => {
  it('shows an empty message instead of a match', () => {
    render(<ThreeWayMatch lines={[]} />);
    expect(screen.getByText('No PO lines to match yet')).toBeInTheDocument();
    expect(screen.queryByText('Match')).toBeNull();
    expect(screen.queryByText(/of 0 lines/)).toBeNull();
  });
  it('shows a neutral badge with no lines', () => {
    render(<ThreeWayMatch.Badge lines={[]} />);
    expect(screen.getByText('No lines')).toBeInTheDocument();
    expect(screen.queryByText('Match')).toBeNull();
  });
  it('shows placeholder rows while loading and an error with Reload', async () => {
    const { container, rerender } = render(<ThreeWayMatch lines={[ok]} loading />);
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelector('tfoot')).toBeNull();
    const onRetry = vi.fn();
    rerender(<ThreeWayMatch lines={[ok]} error onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('The lines could not be loaded');
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(onRetry).toHaveBeenCalled();
  });
});

describe('ThreeWayMatch accepting a variance', () => {
  it('names the item on each accept button', () => {
    render(<ThreeWayMatch lines={[pricey, wrong]} tolerance={TOL} onAccept={() => {}} />);
    expect(screen.getByRole('button', { name: 'Accept variance: Toner' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Accept variance: Chair' })).toBeInTheDocument();
  });
  it('accepts a line within tolerance at once, then offers Undo and moves focus', async () => {
    const onAccept = vi.fn();
    render(<Controlled onAccept={onAccept} />);
    await userEvent.click(screen.getByRole('button', { name: 'Accept variance: Toner' }));
    expect(onAccept).toHaveBeenCalledWith('b', pricey, expect.any(Object), undefined);
    expect(screen.getByText('Variance of Toner accepted')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Undo acceptance: Toner' })).toHaveFocus());
  });
  it('asks for a reason before accepting a mismatch, and Undo brings the mismatch back', async () => {
    const onAccept = vi.fn();
    const onUnaccept = vi.fn();
    const { container } = render(<Controlled onAccept={onAccept} onUnaccept={onUnaccept} />);
    await userEvent.click(screen.getByRole('button', { name: 'Accept variance: Chair' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Chair differs by +100 (+4.2%)');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Accept variance' }));
    expect(onAccept).not.toHaveBeenCalled(); // a reason is needed
    await userEvent.type(within(dialog).getByRole('textbox'), 'Price agreed by phone');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Accept variance' }));
    expect(onAccept).toHaveBeenCalledWith('c', wrong, expect.any(Object), 'Price agreed by phone');
    await waitFor(() => expect(container.querySelector('tr[data-row-key="c"]').dataset.status).toBe('accepted'));
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onUnaccept).toHaveBeenCalledWith('c', wrong, expect.any(Object));
    await waitFor(() => expect(container.querySelector('tr[data-row-key="c"]').dataset.status).toBe('mismatch'));
    expect(screen.queryByText('Variance of Chair accepted')).toBeNull();
  }, 15000);
  it('takes extra actions next to the built-in button', () => {
    render(<ThreeWayMatch lines={[wrong]} onAccept={() => {}} extraActions={(line) => <button type="button">Hold {line.item}</button>} />);
    expect(screen.getByRole('button', { name: 'Hold Chair' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Accept variance: Chair' })).toBeInTheDocument();
  });
});
