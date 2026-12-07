import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { NotFound } from './not-found';

const bridge = probeBridge();

describe('NotFound', () => {
  it('shows the 404 text, a named search field with its key hint, and the homepage button', async () => {
    await render(NotFound);
    expect(screen.getByText('404 - Not Found')).toBeVisible();
    expect(
      screen.getByText("The page you're looking for doesn't exist. Try searching for what you need below."),
    ).toBeVisible();
    const field = screen.getByRole('textbox', { name: 'Search pages' });
    expect(field).toHaveAttribute('placeholder', 'Try searching for pages...');
    expect(screen.getByText('/').tagName).toBe('KBD');
    expect(screen.getByRole('button', { name: 'Go to homepage' })).toHaveAttribute('data-variant', 'link');
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(NotFound);
    const ready = await checkAgentReady(bridge, fixture, 'not-found');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([2, 3]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['input', 'Search pages'],
      ['button', 'Go to homepage'],
    ]);
  });

  it('takes a search that an agent types into the field', async () => {
    await render(NotFound);
    const result = await bridge.agent.act({ steps: [{ ref: 'Search pages', action: 'setValue', args: ['pricing'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Search pages' })).toHaveValue('pricing');
  });

  it('lets an agent press the homepage button by its text', async () => {
    await render(NotFound);
    const result = await bridge.agent.act({ steps: [{ ref: 'Go to homepage', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
