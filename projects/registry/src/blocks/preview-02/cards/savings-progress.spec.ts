// `stubChartLayout` gives every element a box, so Unovis draws.
// Not covered: where a mark sits, the tooltip under the pointer (jsdom has no hit testing), and
// colors.
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { stubChartLayout } from '../../../../testing/chart-layout';
import { SavingsProgress } from './savings-progress';

const bridge = probeBridge();

stubChartLayout();

let fixture: ComponentFixture<SavingsProgress>;

async function render() {
  fixture = TestBed.createComponent(SavingsProgress);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

afterEach(() => fixture.destroy());

const marks = (card: HTMLElement) =>
  [...card.querySelectorAll<SVGPathElement>('[data-slot="chart-plot"] svg path')].filter((path) =>
    path.style.fill.startsWith('var(--color-'),
  );

describe('SavingsProgress', () => {
  it('shows the three facts of the goal, with a line between each', async () => {
    const card = await render();
    const footer = card.querySelector('[data-slot="card-footer"]')!;
    const facts = [...footer.querySelectorAll(':scope > .justify-between')].map((row) =>
      [...row.children].map((cell) => cell.textContent?.trim()),
    );
    expect(facts).toEqual([
      ['Projected Finish', 'October 2024'],
      ['Monthly Average', '$1,250'],
      ['Top Contributor', 'Auto-Transfer'],
    ]);
    expect(footer.querySelectorAll('[data-slot="separator"]')).toHaveLength(2);
  });

  it('has no control, so the bridge lists nothing and nothing takes focus', async () => {
    const card = await render();
    expect(agentEntries(bridge.agent)).toEqual([]);
    expect(card.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')).toHaveLength(0);
  });

  it('is agent-ready', async () => {
    await render();
    const ready = await checkAgentReady(bridge, fixture, 'savings-progress');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([0, 0]);
  });

  it('draws the saved and the remaining share around the amount, as one named image with a data table', async () => {
    const card = await render();
    await waitFor(() => expect(marks(card)).toHaveLength(2));
    expect(marks(card).map((path) => path.style.fill)).toEqual(['var(--color-saved)', 'var(--color-remaining)']);
    const plot = screen.getByRole('img', { name: 'Savings goal, $24,000 saved of $30,000, donut chart' });
    await waitFor(() => expect(plot.querySelector('svg')).toHaveTextContent('$24,00080% of $30,000'));
    expect(plot.querySelectorAll('[tabindex], a[href], button')).toHaveLength(0);

    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows.map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
      ['Share', 'Amount'],
      ['Saved', '24000'],
      ['Remaining', '6000'],
    ]);
  });
});
