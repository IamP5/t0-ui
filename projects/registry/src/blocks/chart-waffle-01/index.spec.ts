// The chart-waffle-01 block: 100 squares in the order of the table, the table a screen reader gets,
// and that nothing is hidden before a script runs.
// Not covered: the reveal and the painted layout, which verification/motion/chart-blocks.test.ts reads.
import { render, within } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { ChartWaffle01 } from './index';

const bridge = probeBridge();

describe('ChartWaffle01', () => {
  it('draws as many squares as each row of the table says, in the same order', async () => {
    const { container } = await render(ChartWaffle01);
    const squares = [...container.querySelectorAll<HTMLElement>('[aria-hidden="true"] > .aspect-square')];
    expect(squares).toHaveLength(100);
    const rows = within(container as HTMLElement).getAllByRole('row').slice(1);
    let at = 0;
    for (const row of rows) {
      const color = row.querySelector<HTMLElement>('th [aria-hidden]')!.style.backgroundColor;
      expect(color).toMatch(/^var\(--/);
      const share = parseInt(within(row).getAllByRole('cell')[1]!.textContent!);
      expect(squares.slice(at, at + share).every((square) => square.style.backgroundColor === color)).toBe(true);
      at += share;
    }
    expect(at).toBe(100);
  });

  it('says every number in a named table', async () => {
    const { container } = await render(ChartWaffle01);
    const table = within(within(container as HTMLElement).getByRole('table', { name: 'Storage by type of file' }));
    expect(table.getAllByRole('columnheader').map((cell) => cell.textContent!.trim())).toEqual(['Type', 'Size', 'Share']);
    expect(table.getAllByRole('row').slice(1).map((row) => [...row.children].map((cell) => cell.textContent!.trim()))).toEqual([
      ['Video', '860 GB', '43%'],
      ['Images', '480 GB', '24%'],
      ['Documents', '260 GB', '13%'],
      ['Free', '400 GB', '20%'],
    ]);
  });

  it('lays the chart beside the table in an element of its own, because the content of a card is a column in vega', async () => {
    const { container } = await render(ChartWaffle01);
    const content = container.querySelector('[data-slot="card-content"]')!;
    expect(content.className).not.toMatch(/grid-cols|flex-row/);
    expect(content.children).toHaveLength(1);
    expect([...content.firstElementChild!.children].map((child) => child.tagName)).toEqual(['DIV', 'TABLE']);
  });

  it('hides no square before it knows where it is', async () => {
    const { container } = await render(ChartWaffle01);
    expect(container.querySelector('[data-reveal="pending"]')).toBeNull();
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(ChartWaffle01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'chart-waffle-01')).failures).toEqual([]);
  });
});
