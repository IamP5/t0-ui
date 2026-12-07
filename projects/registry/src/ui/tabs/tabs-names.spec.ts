import { render, screen } from '@testing-library/angular';
import { agentEntries, probeBridge } from '../../../testing/agent';
import { Tabs, TabsList, TabsPanel, TabsTab } from './tabs';

const bridge = probeBridge();

// guide.md says how to name a tab. This holds it to what ui-sdk's bridge and the accessibility tree do.
describe('Tabs names', () => {
  it('names an icon-only tab by its aria-label, and a tab with text by its text for the bridge', async () => {
    await render(
      `<div t0Tabs defaultValue="layout">
        <div t0TabsList aria-label="View">
          <button t0TabsTab value="layout" aria-label="Preview"><svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z" /></svg></button>
          <button t0TabsTab value="code" aria-label="Source">Code</button>
          <button t0TabsTab value="raw"><svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z" /></svg></button>
        </div>
        <div t0TabsPanel value="layout">The rendered component.</div>
        <div t0TabsPanel value="code">The source.</div>
        <div t0TabsPanel value="raw">The raw output.</div>
      </div>`,
      { imports: [Tabs, TabsList, TabsPanel, TabsTab] },
    );
    expect(screen.getByRole('tab', { name: 'Preview' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Source' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Code' })).not.toBeInTheDocument();

    const [view] = agentEntries(bridge.agent);
    expect(view).toMatchObject({
      component: 'tabs',
      label: 'View',
      items: [
        { value: 'layout', label: 'Preview' },
        { value: 'code', label: 'Code' },
        { value: 'raw', label: '' },
      ],
    });
    const byLabel = await bridge.agent.act({ steps: [{ ref: 'View', action: 'setValue', args: ['Source'] }] });
    expect(byLabel.error?.message).toMatch(/^No item "Source" in View .*Its items: Preview, Code, \.$/);
    const byText = await bridge.agent.act({ steps: [{ ref: 'View', action: 'setValue', args: ['Code'] }] });
    expect(byText.ok, byText.error?.message).toBe(true);
    const iconOnly = await bridge.agent.act({ steps: [{ ref: 'View', action: 'setValue', args: ['Preview'] }] });
    expect(iconOnly.ok, iconOnly.error?.message).toBe(true);
    expect(screen.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true');
  });
});
