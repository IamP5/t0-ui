// jsdom loads no image, so each avatar stays on its initials here. The swap to the photo is not covered.
import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { NoTeamMembers } from './no-team-members';

const bridge = probeBridge();

describe('NoTeamMembers', () => {
  it('shows three large avatars with their initials, the text and the invite button', async () => {
    const { container } = await render(NoTeamMembers);
    const avatars = [...container.querySelectorAll('[data-slot="avatar"]')];
    expect(avatars.map((avatar) => [avatar.getAttribute('data-size'), avatar.textContent?.trim()])).toEqual([
      ['lg', 'CN'],
      ['lg', 'LR'],
      ['lg', 'ER'],
    ]);
    expect(screen.getByText('No Team Members')).toBeVisible();
    expect(screen.getByText('Invite your team to collaborate on this project.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Invite Members' })).toHaveAttribute('data-size', 'sm');
  });

  it('is agent-ready, with each avatar named by its image', async () => {
    const { fixture } = await render(NoTeamMembers);
    const ready = await checkAgentReady(bridge, fixture, 'no-team-members');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([4, 1]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['avatar', '@shadcn'],
      ['avatar', '@maxleiter'],
      ['avatar', '@evilrabbit'],
      ['button', 'Invite Members'],
    ]);
  });

  it('lets an agent press the invite button by its text', async () => {
    await render(NoTeamMembers);
    const result = await bridge.agent.act({ steps: [{ ref: 'Invite Members', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
