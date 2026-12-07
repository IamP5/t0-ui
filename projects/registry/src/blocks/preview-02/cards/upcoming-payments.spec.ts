// The clock is fixed at April 15, 2024, so today is the day of the first payment. Only `Date` is
// faked. Not covered: the `md:` cell size, which needs a viewport.
import type { ComponentFixture } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { UpcomingPayments } from './upcoming-payments';

const bridge = probeBridge();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2024, 3, 15, 12));
});

afterEach(() => {
  vi.useRealTimers();
});

async function act(fixture: ComponentFixture<unknown>, ...steps: { ref: string; action: string; args?: unknown[] }[]) {
  const result = await bridge.agent.act({ steps });
  fixture.detectChanges();
  await fixture.whenStable();
  return result;
}

const selected = () =>
  screen
    .getAllByRole('gridcell')
    .filter((day) => day.getAttribute('aria-selected') === 'true')
    .map((day) => day.getAttribute('aria-label') ?? day.textContent?.trim());

describe('UpcomingPayments', () => {
  it('shows the month of today with today picked, and the three payments with their amounts', async () => {
    const { container } = await render(UpcomingPayments);
    expect(screen.getByText('Upcoming Payments')).toHaveAttribute('data-slot', 'card-title');
    expect(screen.getByText('Select a date to view scheduled payments.')).toHaveAttribute('data-slot', 'card-description');
    const calendar = container.querySelector('[data-slot="calendar"]')!;
    expect(calendar).toHaveAttribute('aria-label', 'Payment date');
    expect(calendar).toHaveClass('w-full', '[--cell-size:--spacing(8)]', 'md:[--cell-size:--spacing(10)]');
    expect(calendar.closest('[data-slot="item"]')).toHaveAttribute('data-variant', 'outline');
    expect(screen.getByRole('grid', { name: 'April 2024' })).toBeInTheDocument();
    const today = screen.getByRole('gridcell', { name: 'Monday, April 15, 2024' });
    expect(today).toHaveAttribute('aria-current', 'date');
    expect(selected()).toEqual(['Monday, April 15, 2024']);
    const list = screen.getByRole('list');
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((payment) => [
          payment.getAttribute('data-variant'),
          payment.querySelector('[data-slot="item-title"]')?.textContent?.trim(),
          payment.querySelector('[data-slot="item-description"]')?.textContent?.trim(),
          payment.querySelector('[data-slot="badge"]')?.textContent?.trim(),
          payment.querySelector('[data-slot="badge"]')?.getAttribute('data-variant'),
        ]),
    ).toEqual([
      ['muted', 'Netflix Subscription', 'Apr 15, 2024', '$19.99', 'secondary'],
      ['muted', 'Rent Payment', 'Apr 1, 2024', '$2,400.00', 'secondary'],
      ['muted', 'Auto Insurance', 'Apr 22, 2024', '$186.00', 'secondary'],
    ]);
  });

  it('is agent-ready, with the calendar as its one control', async () => {
    const { fixture } = await render(UpcomingPayments);
    const ready = await checkAgentReady(bridge, fixture, 'upcoming-payments');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 4]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label, entry['value']])).toEqual([
      ['calendar', 'Payment date', '2024-04-15'],
    ]);
  });

  it('picks the day an agent sets', async () => {
    const { fixture } = await render(UpcomingPayments);
    const result = await act(fixture, { ref: 'Payment date', action: 'setValue', args: ['2024-04-22'] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(selected()).toEqual(['Monday, April 22, 2024']);
  });

  it('turns to the next month for an agent', async () => {
    const { fixture } = await render(UpcomingPayments);
    const result = await act(fixture, { ref: 'Payment date', action: 'next' });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('grid', { name: 'May 2024' })).toBeInTheDocument();
  });

  it('picks the next day on an arrow key and Enter', async () => {
    const { fixture } = await render(UpcomingPayments);
    const user = userEvent.setup();
    screen.getByRole('gridcell', { name: 'Monday, April 15, 2024' }).focus();
    await user.keyboard('{ArrowRight}{Enter}');
    fixture.detectChanges();
    expect(selected()).toEqual(['Tuesday, April 16, 2024']);
  });
});
