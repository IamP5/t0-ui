import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { GithubProfile } from './github-profile';

const bridge = probeBridge();

const text = (element: Element | null) => element?.textContent?.replace(/\s+/g, ' ').trim();

describe('GithubProfile', () => {
  it('shows the header, three named fields with their descriptions, and the save button', async () => {
    const { container } = await render(GithubProfile);
    expect(screen.getByText('Profile')).toBeVisible();
    expect(screen.getByText('Manage your profile information.')).toBeVisible();

    // shadcn's visible label stays "Name". Hidden words make the name its own, since another card has a Name field.
    const label = container.querySelector('[data-slot="field-label"]')!;
    expect(label.firstChild?.textContent?.trim()).toBe('Name');
    expect(label.querySelector('.sr-only')).toHaveTextContent(/^on your profile$/);
    expect(screen.getByRole('textbox', { name: 'Name on your profile' })).toHaveAttribute('placeholder', 'shadcn');
    const email = screen.getByRole('combobox', { name: 'Public Email' });
    expect(email).toHaveValue('m@shadcn.com');
    expect(within(email).getAllByRole<HTMLOptionElement>('option').map((option) => [option.value, option.text])).toEqual([
      ['m@shadcn.com', 'm@shadcn.com'],
      ['m@gmail.com', 'm@gmail.com'],
    ]);
    expect(screen.getByRole('textbox', { name: 'Bio' })).toHaveAttribute(
      'placeholder',
      'Tell us a little bit about yourself',
    );

    expect([...container.querySelectorAll('[data-slot="field-description"]')].map(text)).toEqual([
      'Your name may appear around GitHub where you contribute or are mentioned. You can remove it at any time.',
      'You can manage verified email addresses in your email settings.',
      'You can @mention other users and organizations to link to them.',
    ]);
    expect(screen.getByRole('link', { name: 'email settings' })).toHaveAttribute('href', '#email-settings');

    const save = screen.getByRole<HTMLButtonElement>('button', { name: 'Save Profile' });
    expect(save.form).toBe(container.querySelector('form#profile'));
    expect(save).toHaveAttribute('type', 'button');
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(GithubProfile);
    const ready = await checkAgentReady(bridge, fixture, 'github-profile');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([5, 7]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['input', 'Name on your profile'],
      ['native-select', 'Public Email'],
      ['button', 'email settings'],
      ['textarea', 'Bio'],
      ['button', 'Save Profile'],
    ]);
  });

  it('takes a name, a public email and a bio from an agent', async () => {
    await render(GithubProfile);
    const result = await bridge.agent.act({
      steps: [
        { ref: 'Name on your profile', action: 'setValue', args: ['Ada'] },
        { ref: 'Public Email', action: 'setValue', args: ['m@gmail.com'] },
        { ref: 'Bio', action: 'setValue', args: ['Writes programs'] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Name on your profile' })).toHaveValue('Ada');
    expect(screen.getByRole('combobox', { name: 'Public Email' })).toHaveValue('m@gmail.com');
    expect(screen.getByRole('textbox', { name: 'Bio' })).toHaveValue('Writes programs');
  });

  it('takes a name, a public email and a bio from a person', async () => {
    await render(GithubProfile);
    const name = screen.getByRole('textbox', { name: 'Name on your profile' });
    const email = screen.getByRole('combobox', { name: 'Public Email' });
    const bio = screen.getByRole('textbox', { name: 'Bio' });
    await userEvent.type(name, 'Grace');
    await userEvent.selectOptions(email, 'm@gmail.com');
    await userEvent.type(bio, 'Finds bugs');
    expect(name).toHaveValue('Grace');
    expect(email).toHaveValue('m@gmail.com');
    expect(bio).toHaveValue('Finds bugs');
  });

  it('keeps the page when the form is submitted, and the save button is not a submit button', async () => {
    const { container } = await render(GithubProfile);
    const form = container.querySelector('form')!;
    const events: boolean[] = [];
    form.addEventListener('submit', (event) => events.push(event.defaultPrevented));
    const result = await bridge.agent.act({ steps: [{ ref: 'Save Profile', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(events).toEqual([]);
    form.requestSubmit();
    expect(events).toEqual([true]);
  });
});
