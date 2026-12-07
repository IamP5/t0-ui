import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { Shortcuts } from './shortcuts';

const bridge = probeBridge();

describe('Shortcuts', () => {
  it('lists five shortcuts with their keys, and a separator between each two', async () => {
    await render(Shortcuts);
    expect(screen.getByText('Shortcuts')).toBeVisible();
    const list = screen.getByRole('list');
    expect(list).toHaveAttribute('data-size', 'xs');
    const rows = [...list.querySelectorAll('[data-slot="item"]')].map((item) => [
      item.querySelector('[data-slot="item-title"]')?.textContent?.trim(),
      [...item.querySelectorAll('kbd')].map((key) => key.textContent?.trim()),
      item.getAttribute('data-size'),
    ]);
    expect(rows).toEqual([
      ['Search', ['⌘', 'K'], 'xs'],
      ['Quick Actions', ['⌘', 'J'], 'xs'],
      ['New File', ['⌘', 'N'], 'xs'],
      ['Save', ['⌘', 'S'], 'xs'],
      ['Toggle Sidebar', ['⌘', 'B'], 'xs'],
    ]);
    expect([...list.children].map((child) => child.getAttribute('data-slot')).join(' ')).toBe(
      'item separator item separator item separator item separator item',
    );
  });

  it('is agent-ready: it holds no control, and shows an agent none', async () => {
    const { fixture } = await render(Shortcuts);
    const ready = await checkAgentReady(bridge, fixture, 'shortcuts');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([0, 0]);
    expect(agentEntries(bridge.agent)).toEqual([]);
    expect(screen.queryAllByRole('button')).toEqual([]);
  });
});
