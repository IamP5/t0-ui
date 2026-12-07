// jsdom has no layout and no SVG text measuring, so this file gives every element a 400 by 250 box
// and text a zero length. That is enough for Unovis to draw. Not covered: where a mark sits, the
// tooltip under the pointer (jsdom has no hit testing), and colors.
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge, unnamedEntries } from '../../../../testing/agent';
import { SleepReport } from './sleep-report';

const bridge = probeBridge();

const html = HTMLElement.prototype;
const svg = SVGElement.prototype as unknown as Record<string, unknown>;
const saved = {
  width: Object.getOwnPropertyDescriptor(html, 'clientWidth'),
  height: Object.getOwnPropertyDescriptor(html, 'clientHeight'),
  length: svg['getComputedTextLength'],
  box: svg['getBBox'],
};

beforeAll(() => {
  Object.defineProperty(html, 'clientWidth', { configurable: true, get: () => 400 });
  Object.defineProperty(html, 'clientHeight', { configurable: true, get: () => 250 });
  svg['getComputedTextLength'] = () => 0;
  svg['getBBox'] = () => ({ x: 0, y: 0, width: 0, height: 0 });
});

afterAll(() => {
  for (const [key, descriptor] of [['clientWidth', saved.width], ['clientHeight', saved.height]] as const)
    if (descriptor) Object.defineProperty(html, key, descriptor);
    else delete (html as unknown as Record<string, unknown>)[key];
  svg['getComputedTextLength'] = saved.length;
  svg['getBBox'] = saved.box;
});

let fixture: ComponentFixture<SleepReport>;

async function render() {
  fixture = TestBed.createComponent(SleepReport);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

afterEach(() => fixture.destroy());

const marks = (card: HTMLElement) =>
  [...card.querySelectorAll<SVGPathElement>('[data-slot="chart-plot"] svg path')].filter((path) =>
    path.style.fill.startsWith('var(--color-'),
  );

const tableRows = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .map((row) => [...row.children].map((cell) => cell.textContent));

describe('SleepReport', () => {
  it('shows the title, the night, the four figures and the rating', async () => {
    const card = await render();
    expect(card.querySelector('[data-slot="card-title"]')).toHaveTextContent(/^Sleep Report$/);
    expect(card.querySelector('[data-slot="card-description"]')).toHaveTextContent(/^Last night · 7h 24m$/);
    const stats = [...card.querySelectorAll('.grid-cols-4 > div')].map((cell) =>
      [...cell.children].map((line) => line.textContent),
    );
    expect(stats).toEqual([
      ['2h 10m', 'Deep'],
      ['3h 48m', 'Light'],
      ['1h 26m', 'REM'],
      ['84', 'Score'],
    ]);
    const badge = card.querySelector('[data-slot="badge"]');
    expect(badge).toHaveTextContent(/^Good$/);
    expect(badge).toHaveAttribute('data-variant', 'outline');
  });

  it('names its one control, and the bridge finds it by that name', async () => {
    await render();
    const entries = agentEntries(bridge.agent);
    expect(unnamedEntries(entries)).toEqual([]);
    expect(entries.map((entry) => entry.label)).toEqual(['Details']);
    expect(screen.getByRole('button', { name: 'Details' })).toHaveAttribute('data-variant', 'outline');
  });

  it('is agent-ready', async () => {
    await render();
    const ready = await checkAgentReady(bridge, fixture, 'sleep-report');
    expect(ready.failures).toEqual([]);
    expect(ready.entries).toBe(1);
  });

  it('lets an agent press Details', async () => {
    await render();
    const result = await bridge.agent.act({ steps: [{ ref: 'Details', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });

  it('draws one bar for each stage with minutes in an hour, as one named image with a data table', async () => {
    const card = await render();
    // 27 cells of the table, less the five that hold 0 minutes.
    await waitFor(() => expect(marks(card)).toHaveLength(22));
    expect(new Set(marks(card).map((path) => path.style.fill))).toEqual(
      new Set(['var(--color-deep)', 'var(--color-light)', 'var(--color-rem)']),
    );
    const plot = screen.getByRole('img', {
      name: 'Minutes of deep, light and REM sleep per hour, 10pm to 6am, stacked bar chart',
    });
    expect(plot.querySelectorAll('[tabindex], a[href], button')).toHaveLength(0);
    expect(tableRows()).toEqual([
      ['Hour', 'Deep', 'Light', 'REM'],
      ['10pm', '0', '30', '0'],
      ['11pm', '20', '10', '0'],
      ['12am', '40', '0', '10'],
      ['1am', '30', '5', '15'],
      ['2am', '10', '20', '30'],
      ['3am', '25', '10', '20'],
      ['4am', '15', '25', '10'],
      ['5am', '5', '35', '15'],
      ['6am', '0', '20', '25'],
    ]);
  });
});
