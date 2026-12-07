// jsdom loads no image, so each avatar stays on its initial here. The swap to the photo is not covered.
import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { Contributors } from './contributors';

const bridge = probeBridge();

const USERNAMES = [
  'shadcn',
  'vercel',
  'nextjs',
  'tailwindlabs',
  'typescript-lang',
  'eslint',
  'prettier',
  'babel',
  'webpack',
  'rollup',
  'parcel',
  'vite',
  'react',
  'vue',
  'angular',
  'solid',
];

describe('Contributors', () => {
  it('shows the count, sixteen avatars on their first letter, and the link to the rest', async () => {
    const { container } = await render(Contributors);
    expect(screen.getByText('Contributors')).toBeVisible();
    expect(screen.getByText('312')).toHaveAttribute('data-variant', 'secondary');
    const avatars = [...container.querySelectorAll('[data-slot="avatar"]')];
    expect(avatars.map((avatar) => avatar.textContent?.trim()).join('')).toBe('svnttepbwrpvrvas');
    expect(screen.getByRole('link', { name: '+ 810 contributors' })).toHaveAttribute('href', '#');
  });

  it('is agent-ready, with each avatar named by its username', async () => {
    const { fixture } = await render(Contributors);
    const ready = await checkAgentReady(bridge, fixture, 'contributors');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([17, 1]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ...USERNAMES.map((username) => ['avatar', username]),
      ['button', '+ 810 contributors'],
    ]);
  });

  it('lets an agent follow the link by its text', async () => {
    await render(Contributors);
    const result = await bridge.agent.act({ steps: [{ ref: '+ 810 contributors', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
