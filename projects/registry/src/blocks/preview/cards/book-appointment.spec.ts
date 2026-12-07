import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { BookAppointment } from './book-appointment';

const bridge = probeBridge();

const pressed = () =>
  screen
    .getAllByRole('button', { pressed: true })
    .map((slot) => slot.textContent?.trim());

describe('BookAppointment', () => {
  it('shows the doctor, the four slots with the first one picked, the note and the book button', async () => {
    await render(BookAppointment);
    expect(screen.getByText('Dr. Sarah Chen · Cardiology')).toBeVisible();
    expect(screen.getByText('Available on March 18, 2026')).toBeVisible();
    const group = screen.getByRole('group', { name: 'Available on March 18, 2026' });
    expect([...group.querySelectorAll('button')].map((slot) => slot.textContent?.trim())).toEqual([
      '9:00 AM',
      '10:30 AM',
      '11:00 AM',
      '1:30 PM',
    ]);
    expect(pressed()).toEqual(['9:00 AM']);
    expect(screen.getByText('New patient?')).toBeVisible();
    expect(screen.getByText('Please arrive 15 minutes early.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Book Appointment' })).toHaveAttribute('data-variant', 'default');
  });

  it('is agent-ready, and booking asks a person first with the picked time', async () => {
    const { fixture } = await render(BookAppointment);
    const ready = await checkAgentReady(bridge, fixture, 'book-appointment');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([6, 7]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label, entry['confirm']])).toEqual([
      ['toggle', 'Available on March 18, 2026', undefined],
      ['toggle', '9:00 AM', undefined],
      ['toggle', '10:30 AM', undefined],
      ['toggle', '11:00 AM', undefined],
      ['toggle', '1:30 PM', undefined],
      ['button', 'Book Appointment', 'Books an appointment with Dr. Sarah Chen on March 18, 2026 at 9:00 AM'],
    ]);
  });

  it('moves the pick to the slot an agent presses, and the question to the person names it', async () => {
    const { fixture } = await render(BookAppointment);
    const result = await bridge.agent.act({ steps: [{ ref: '10:30 AM', action: 'setPressed', args: [true] }] });
    expect(result.ok, result.error?.message).toBe(true);
    fixture.detectChanges();
    expect(pressed()).toEqual(['10:30 AM']);
    expect(screen.getByRole('button', { name: 'Book Appointment' })).toHaveAttribute(
      'data-agent-confirm',
      'Books an appointment with Dr. Sarah Chen on March 18, 2026 at 10:30 AM',
    );
  });

  it('lets an agent press the book button by its text', async () => {
    await render(BookAppointment);
    const result = await bridge.agent.act({ steps: [{ ref: 'Book Appointment', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
