// The chart-brush-01 block: the buttons, the two ends of the brush and the window between them select days, by key
// and by an agent, and the text, the figures and the table follow.
// Not covered: the drawing, a drag and the glide, which verification/motion/chart-brush-01.test.ts does in a browser.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { stubChartLayout } from '../../../testing/chart-layout';
import { rangeText, type Day } from './components/days';
import { VisitorsChart } from './components/visitors-chart';
import { days } from './data';
import { ChartBrush01 } from './index';

stubChartLayout();

const bridge = probeBridge();
const LAST = days.length - 1;

async function open() {
  const { fixture, container } = await render(ChartBrush01);
  await fixture.whenStable();
  const block = within(container as HTMLElement);
  const slider = (name: string) => block.getByRole<HTMLInputElement>('slider', { name });
  return {
    fixture,
    slider,
    user: userEvent.setup(),
    press: (name: string) => block.getByRole('button', { name }),
    /** What the block says is selected, and the days of its table. */
    shown: () => ({
      text: container.querySelector('[data-slot=card-description]')!.textContent,
      days: container.querySelectorAll('tbody tr').length,
      first: container.querySelector('tbody th')!.textContent,
    }),
    pressed: () => block.getAllByRole('button').filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.textContent!.trim()),
    places: () => ['First day', 'Last day'].map((name) => Number(slider(name).value)),
  };
}

describe('ChartBrush01', () => {
  it('opens on the last 90 days, with the brush around them', async () => {
    const { shown, pressed, places } = await open();
    expect(shown()).toEqual({ text: `${rangeText(days, [LAST - 89, LAST])} (90 days)`, days: 90, first: days[LAST - 89]!.date });
    expect(pressed()).toEqual(['90 days']);
    expect(places()).toEqual([LAST - 89, LAST]);
  });

  it('shows the latest days of the button that is pressed', async () => {
    const { shown, pressed, places, press, user, slider } = await open();
    await user.click(press('30 days'));
    expect(shown().days).toBe(30);
    expect(pressed()).toEqual(['30 days']);
    expect(places()).toEqual([LAST - 29, LAST]);
    // All days leave the window no room to move.
    await user.click(press('All'));
    expect(places()).toEqual([0, LAST]);
    expect(slider('Selected days').disabled).toBe(true);
  });

  it('moves one end with the keys, and no closer to the other than a week', async () => {
    const { shown, pressed, places, slider, user } = await open();
    slider('First day').focus();
    await user.keyboard('{ArrowLeft}');
    expect(places()).toEqual([LAST - 90, LAST]);
    expect(shown().days).toBe(91);
    expect(pressed()).toEqual([]);
    await user.keyboard('{End}');
    expect(shown().days).toBe(7);
    expect(slider('First day').getAttribute('aria-valuetext')).toBe('Dec 25, 2025');
  });

  it('moves the window with the keys and keeps its length', async () => {
    const { shown, places, slider, user } = await open();
    slider('Selected days').focus();
    await user.keyboard('{ArrowLeft}{PageDown}');
    expect(places()).toEqual([LAST - 89 - 31, LAST - 31]);
    expect(shown().days).toBe(90);
    expect(slider('Selected days').getAttribute('aria-valuetext')).toBe(rangeText(days, [LAST - 120, LAST - 31]));
    await user.keyboard('{Home}');
    expect(places()).toEqual([0, 89]);
    await user.keyboard('{End}');
    expect(places()).toEqual([LAST - 89, LAST]);
  });

  it('adds up the days that are shown', async () => {
    const { press, user } = await open();
    await user.click(press('30 days'));
    const month = days.slice(-30).map((day) => day.visitors);
    expect(screen.getByText('Total').nextElementSibling!.textContent).toBe(month.reduce((sum, visitors) => sum + visitors, 0).toLocaleString('en-US'));
    expect(screen.getByText('Busiest day').nextElementSibling!.textContent).toBe('Dec 3, 2025');
  });

  it('takes other days, also fewer than the buttons ask for', async () => {
    const { container, fixture } = await render(VisitorsChart, { inputs: { days: days.slice(0, 40) } });
    await fixture.whenStable();
    const text = () => container.querySelector('[data-slot=card-description]')!.textContent;
    const buttons = () => within(container as HTMLElement).getAllByRole('button').map((button) => button.textContent!.trim());
    expect(text()).toBe(`${rangeText(days, [0, 39])} (40 days)`);
    expect(buttons()).toEqual(['30 days', 'All']);
    fixture.componentRef.setInput('days', days.slice(100, 300));
    await fixture.whenStable();
    expect(text()).toBe(`${rangeText(days, [210, 299])} (90 days)`);
    expect(container.querySelectorAll('tbody tr').length).toBe(90);
    fixture.componentRef.setInput('days', []);
    await fixture.whenStable();
    expect(text()).toBe('No days');
    expect(screen.getByText('There are no visitors to show yet.')).toBeTruthy();
  });

  it('keeps the selected days when the rows are read again, and follows the latest ones', async () => {
    const { container, fixture } = await render(VisitorsChart, { inputs: { days: days.slice(0, 300) } });
    await fixture.whenStable();
    const user = userEvent.setup();
    const text = () => container.querySelector('[data-slot=card-description]')!.textContent;
    const give = async (rows: readonly Day[]) => {
      fixture.componentRef.setInput('days', rows);
      await fixture.whenStable();
    };
    // The latest 90 days are still the latest ones when a day comes and the oldest goes.
    await give(days.slice(1, 301));
    expect(text()).toBe(`${rangeText(days, [211, 300])} (90 days)`);
    within(container as HTMLElement).getByRole('slider', { name: 'Selected days' }).focus();
    await user.keyboard('{PageDown}');
    const chosen = `${rangeText(days, [181, 270])} (90 days)`;
    expect(text()).toBe(chosen);
    await give(days.slice(1, 301).map((day) => ({ ...day })));
    expect(text()).toBe(chosen);
    await give(days.slice(5, 310));
    expect(text()).toBe(chosen);
    // A day of the selection is gone.
    await give(days.slice(200, 360));
    expect(text()).toBe(`${rangeText(days, [270, 359])} (90 days)`);
    await user.click(within(container as HTMLElement).getByRole('button', { name: 'All' }));
    await give(days.slice(200));
    expect(text()).toBe(`${rangeText(days, [200, LAST])} (165 days)`);
  });

  it('is agent-ready, and an agent selects days', async () => {
    const { fixture, places } = await open();
    expect((await checkAgentReady(bridge, fixture, 'chart-brush-01')).failures).toEqual([]);
    const result = await bridge.agent.act({ steps: [{ ref: 'Selected days', action: 'setValue', args: [10] }] });
    expect(result.ok, result.error?.message).toBe(true);
    await fixture.whenStable();
    expect(places()).toEqual([10, 99]);
  });
});
