import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { SocialLinks } from './social-links';

const bridge = probeBridge();

const FIELDS = [
  ['Spotify Artist URL', 'spotify.com/artist/3j...2k', null, 'lucide-circle-plus'],
  ['Instagram Handle', '@julianduryea_music', null, 'lucide-camera'],
  ['SoundCloud URL', '', 'soundcloud.com/username', 'lucide-cloud'],
  ['Website', '', 'https://yoursite.com', 'lucide-globe'],
] as const;

describe('SocialLinks', () => {
  it('shows the title, each link field with its value or placeholder and its icon, and both buttons', async () => {
    await render(SocialLinks);
    expect(screen.getByText('Social Links')).toBeVisible();
    for (const [name, value, placeholder, icon] of FIELDS) {
      const field = screen.getByRole('textbox', { name });
      expect(field).toHaveValue(value);
      if (placeholder) expect(field).toHaveAttribute('placeholder', placeholder);
      expect(field.closest('[data-slot="input-group"]')?.querySelector(`svg.${icon}`)).toHaveAttribute(
        'aria-hidden',
        'true',
      );
    }
    expect(screen.getByRole('button', { name: 'Discard' })).toHaveAttribute('data-variant', 'secondary');
    expect(screen.getByRole('button', { name: 'Save Changes' })).toHaveAttribute('data-variant', 'default');
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(SocialLinks);
    const ready = await checkAgentReady(bridge, fixture, 'social-links');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([6, 10]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['input', 'Spotify Artist URL'],
      ['input', 'Instagram Handle'],
      ['input', 'SoundCloud URL'],
      ['input', 'Website'],
      ['button', 'Discard'],
      ['button', 'Save Changes'],
    ]);
  });

  it('takes every link from an agent', async () => {
    await render(SocialLinks);
    const values = FIELDS.map(([name]) => [name, `new ${name}`] as const);
    const result = await bridge.agent.act({
      steps: values.map(([ref, value]) => ({ ref, action: 'setValue', args: [value] })),
    });
    expect(result.ok, result.error?.message).toBe(true);
    for (const [name, value] of values) {
      expect(screen.getByRole('textbox', { name })).toHaveValue(value);
    }
  });

  it('takes every link that a person types', async () => {
    await render(SocialLinks);
    for (const [name, value] of FIELDS) {
      const field = screen.getByRole('textbox', { name });
      await userEvent.type(field, '/x');
      expect(field).toHaveValue(`${value}/x`);
    }
  });

  it.for(['Discard', 'Save Changes'])('lets an agent press %s by its text', async (name) => {
    await render(SocialLinks);
    const result = await bridge.agent.act({ steps: [{ ref: name, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});
