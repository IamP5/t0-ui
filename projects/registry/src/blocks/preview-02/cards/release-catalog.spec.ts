// jsdom applies no stylesheet. Not covered: the muted row surface, the bordered ticker tile, and
// the painted pressed state of a toggle.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { ReleaseCatalog } from './release-catalog';

const bridge = probeBridge();

const TYPES = ['Stocks', 'ETFs', 'REITs'];

const ROWS = [
  ['VOO', 'Vanguard S&P 500 ETF', '112 Shares · Jan 2021', 'ETF', 'Value', '$48,230.40'],
  ['VIG', 'Vanguard Dividend Appreciation', '450 Shares · Mar 2022', 'ETF', 'Value', '$26,033.79'],
  ['AAPL', 'Apple Inc.', '85 Shares · Nov 2020', 'Stock', 'Value', '$18,488.90'],
  ['O', 'Realty Income Corp', '320 Shares · Jun 2023', 'REIT', 'Value', '$15,136.59'],
];

const text = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, ' ').trim();

const pressed = () => TYPES.map((name) => [name, screen.getByRole('button', { name }).getAttribute('aria-pressed')]);

const act = async (ref: string, action: string, ...args: unknown[]) => {
  const result = await bridge.agent.act({ steps: [{ ref, action, args }] });
  expect(result.ok, result.error?.message).toBe(true);
  await settle();
};

describe('ReleaseCatalog', () => {
  it('shows the search field, ETFs pressed, and the four holdings as a list of muted rows', async () => {
    await render(ReleaseCatalog);
    expect(screen.getByRole('textbox', { name: 'Search holdings' })).toHaveAttribute(
      'placeholder',
      'Search holdings or tickers...',
    );
    const group = screen.getByRole('group', { name: 'Holding type' });
    expect([group.getAttribute('data-variant'), group.getAttribute('data-spacing')]).toEqual(['outline', '1']);
    expect(pressed()).toEqual([
      ['Stocks', 'false'],
      ['ETFs', 'true'],
      ['REITs', 'false'],
    ]);
    const rows = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(rows.map((row) => row.getAttribute('data-variant'))).toEqual(['muted', 'muted', 'muted', 'muted']);
    expect(
      rows.map((row) => [
        text(row.querySelector('[data-slot="item-media"]')),
        text(row.querySelector('[data-slot="item-title"]')),
        text(row.querySelector('[data-slot="item-description"]')),
        text(row.querySelector('[data-slot="badge"]')),
        ...[...row.querySelectorAll('.items-end > span')].map(text),
      ]),
    ).toEqual(ROWS);
  });

  it('is agent-ready: the field, and the group with its three toggles', async () => {
    const { fixture } = await render(ReleaseCatalog);
    const ready = await checkAgentReady(bridge, fixture, 'release-catalog');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([5, 7]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['input', 'Search holdings'],
      ['toggle', 'Holding type'],
      ['toggle', 'Stocks'],
      ['toggle', 'ETFs'],
      ['toggle', 'REITs'],
    ]);
  });

  it('takes a ticker that a person types, and one that an agent fills', async () => {
    const user = userEvent.setup();
    await render(ReleaseCatalog);
    const search = screen.getByRole<HTMLInputElement>('textbox', { name: 'Search holdings' });
    await user.type(search, 'VOO');
    expect(search.value).toBe('VOO');
    await act('Search holdings', 'setValue', 'AAPL');
    expect(search.value).toBe('AAPL');
  });

  it('switches to Stocks when an agent picks it', async () => {
    await render(ReleaseCatalog);
    await act('Holding type', 'setValue', ['stocks']);
    expect(pressed()).toEqual([
      ['Stocks', 'true'],
      ['ETFs', 'false'],
      ['REITs', 'false'],
    ]);
  });

  it('switches to REITs from the keyboard', async () => {
    const user = userEvent.setup();
    await render(ReleaseCatalog);
    screen.getByRole('button', { name: 'ETFs' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: 'REITs' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(pressed()).toEqual([
      ['Stocks', 'false'],
      ['ETFs', 'false'],
      ['REITs', 'true'],
    ]);
  });
});
