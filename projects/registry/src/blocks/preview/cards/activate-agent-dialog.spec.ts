import { render, screen, within } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { ActivateAgentDialog } from './activate-agent-dialog';

const bridge = probeBridge();

const CONFIRM = "Enables Vercel Agent for the team and accepts Vercel's Public Beta Agreement and AI Product Terms";

const text = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, ' ').trim();

describe('ActivateAgentDialog', () => {
  it('shows the title, the terms with two links, three features, the credit note and two buttons', async () => {
    const { container } = await render(ActivateAgentDialog);
    expect(screen.getByText('Ship faster & safer with Vercel Agent')).toBeVisible();
    expect(text(container.querySelector('[data-slot="card-description"]'))).toBe(
      "Your use is subject to Vercel's Public Beta Agreement and AI Product Terms.",
    );
    expect(screen.getAllByRole('link').map((link) => [text(link), link.getAttribute('href')])).toEqual([
      ['Public Beta Agreement', '#'],
      ['AI Product Terms', '#'],
    ]);

    const titles = [...container.querySelectorAll('[data-slot="item-title"]')];
    expect(titles.map(text)).toEqual([
      'Code reviews with full codebase context to catch hard-to-find bugs.',
      'Code suggestions validated in sandboxes before you merge.',
      'Root-cause analysis for production issues with deployment context. Requires Observability Plus',
    ]);
    expect(titles.map((title) => [...title.querySelectorAll('strong')].map(text))).toEqual([
      ['Code reviews', 'hard-to-find'],
      ['Code suggestions'],
      ['Root-cause analysis'],
    ]);
    expect(titles.map((title) => text(title.querySelector('[data-slot="badge"]')))).toEqual([
      undefined,
      undefined,
      'Requires Observability Plus',
    ]);
    expect(container.querySelectorAll('[data-slot="item-media"] svg[aria-hidden="true"]')).toHaveLength(3);

    expect(within(container).getByRole('alert')).toHaveTextContent(
      'Pro teams get $100 in Vercel Agent trial credit for 2 weeks after activation.',
    );
    const cancel = screen.getByRole('button', { name: 'Cancel agent activation' });
    expect(cancel).toHaveTextContent(/^Cancel$/);
    expect(cancel).toHaveAttribute('data-variant', 'outline');
    expect(screen.getByRole('button', { name: 'Enable with $100 credits' })).toHaveAttribute('data-variant', 'default');
  });

  it('is agent-ready, and enabling the agent asks a person first', async () => {
    const { fixture } = await render(ActivateAgentDialog);
    const ready = await checkAgentReady(bridge, fixture, 'activate-agent-dialog');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([4, 4]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label, entry['confirm']])).toEqual([
      ['button', 'Public Beta Agreement', undefined],
      ['button', 'AI Product Terms', undefined],
      ['button', 'Cancel agent activation', undefined],
      ['button', 'Enable with $100 credits', CONFIRM],
    ]);
  });

  it.for(['Public Beta Agreement', 'AI Product Terms', 'Cancel agent activation', 'Enable with $100 credits'])(
    'lets an agent press %s by its name',
    async (label) => {
      await render(ActivateAgentDialog);
      const result = await bridge.agent.act({ steps: [{ ref: label, action: 'press' }] });
      expect(result.ok, result.error?.message).toBe(true);
    },
  );
});
