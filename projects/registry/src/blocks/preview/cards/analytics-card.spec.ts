// jsdom has no layout and no SVG text measuring, so this file gives every element a 400 by 250 box
// and text a zero length. That is enough for Unovis to draw. Not covered: where a mark sits, the
// tooltip under the pointer (jsdom has no hit testing), and colors.
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge, unnamedEntries } from '../../../../testing/agent';
import { AnalyticsCard } from './analytics-card';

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

let fixture: ComponentFixture<AnalyticsCard>;

async function render() {
  fixture = TestBed.createComponent(AnalyticsCard);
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

describe('AnalyticsCard', () => {
  it('shows the title, the visitor count and its change', async () => {
    const card = await render();
    expect(card.querySelector('[data-slot="card-title"]')).toHaveTextContent(/^Analytics$/);
    expect(card.querySelector('[data-slot="card-description"]')).toHaveTextContent('418.2K Visitors +10%');
    expect(card.querySelector('[data-slot="badge"]')).toHaveTextContent(/^\+10%$/);
    expect(card.querySelector('[data-slot="card"]')).toHaveAttribute('data-size', 'sm');
  });

  it('names its one control, and the bridge finds it by that name', async () => {
    await render();
    const entries = agentEntries(bridge.agent);
    expect(unnamedEntries(entries)).toEqual([]);
    expect(entries.map((entry) => entry.label)).toEqual(['View Analytics']);
    expect(screen.getByRole('button', { name: 'View Analytics' })).toHaveAttribute('data-variant', 'outline');
  });

  it('is agent-ready', async () => {
    await render();
    const ready = await checkAgentReady(bridge, fixture, 'analytics-card');
    expect(ready.failures).toEqual([]);
    expect(ready.entries).toBe(1);
  });

  it('lets an agent press View Analytics', async () => {
    await render();
    const result = await bridge.agent.act({ steps: [{ ref: 'View Analytics', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });

  it('draws one area in the series color, as one named image with a data table', async () => {
    const card = await render();
    await waitFor(() => expect(marks(card)).toHaveLength(1));
    expect(marks(card)[0].style.fill).toBe('var(--color-visitors)');
    const plot = screen.getByRole('img', { name: 'Visitors per month, January to June, area chart' });
    expect(plot.querySelectorAll('[tabindex], a[href], button')).toHaveLength(0);
    expect(tableRows()).toEqual([
      ['Month', 'Visitors'],
      ['January', '186'],
      ['February', '305'],
      ['March', '237'],
      ['April', '73'],
      ['May', '209'],
      ['June', '214'],
    ]);
  });
});
