// jsdom has no layout and no SVG text measuring, so this file gives every element a 400 by 250 box
// and text a zero length. That is enough for Unovis to draw. Not covered: where a mark sits, the
// tooltip under the pointer (jsdom has no hit testing), and colors.
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge, unnamedEntries } from '../../../../testing/agent';
import { Visitors } from './visitors';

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

let fixture: ComponentFixture<Visitors>;

async function render() {
  fixture = TestBed.createComponent(Visitors);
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

describe('Visitors', () => {
  it('shows the title, the period and the trend computed from the last two months', async () => {
    const card = await render();
    expect(card.querySelector('[data-slot="card-title"]')).toHaveTextContent(/^Visitors$/);
    expect(card.querySelector('[data-slot="card-description"]')).toHaveTextContent(/^Last 6 months$/);
    const badge = card.querySelector('[data-slot="badge"]');
    expect(badge).toHaveTextContent(/^\+2% vs last month$/);
    expect(badge).toHaveAttribute('data-variant', 'secondary');
  });

  it('has no control, so the bridge lists nothing and nothing takes focus', async () => {
    const card = await render();
    expect(agentEntries(bridge.agent)).toEqual([]);
    expect(card.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')).toHaveLength(0);
  });

  it('is agent-ready', async () => {
    await render();
    const ready = await checkAgentReady(bridge, fixture, 'visitors');
    expect(ready.failures).toEqual([]);
    expect(unnamedEntries(agentEntries(bridge.agent))).toEqual([]);
  });

  it('draws one area in the series color, as one named image with a data table', async () => {
    const card = await render();
    await waitFor(() => expect(marks(card)).toHaveLength(1));
    expect(marks(card)[0].style.fill).toBe('var(--color-desktop)');
    const plot = screen.getByRole('img', { name: 'Desktop visitors per month, January to June, area chart' });
    expect(plot.querySelectorAll('[tabindex], a[href], button')).toHaveLength(0);
    expect(tableRows()).toEqual([
      ['Month', 'Desktop'],
      ['January', '186'],
      ['February', '305'],
      ['March', '237'],
      ['April', '73'],
      ['May', '209'],
      ['June', '214'],
    ]);
  });
});
