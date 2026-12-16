// The onboarding-01 block: the order of its three steps, what each of them checks and keeps, and an
// agent that goes through it.
// Not covered: the painted layout and the motion between two steps, which the stepper's own tests read.
import { render, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Onboarding01 } from './index';
import { PAGE_TEXT } from '../../../testing/announcers';

// One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
const bridge = probeBridge();

async function open() {
  const user = userEvent.setup();
  const { container, fixture } = await render(Onboarding01);
  const page = within(container as HTMLElement);
  const title = () => page.getByRole('heading', { level: 1 }).textContent!.trim();
  const field = (name: string) => page.getByRole('textbox', { name });
  const press = async (name: string) => {
    await user.click(page.getByRole('button', { name }));
    await fixture.whenStable();
    // The stepper moves focus to the step that came in with the next frame.
    await new Promise((resolve) => requestAnimationFrame(resolve));
  };
  const type = async (name: string, keys: string) => {
    await user.click(field(name));
    await user.keyboard(keys);
    await fixture.whenStable();
  };
  /** Goes on as a person does, who takes longer than a double click to read a step. */
  const next = async (name: string) => {
    later();
    await press(name);
  };
  const summary = () => Object.fromEntries(page.getAllByRole('term').map((term) => [term.textContent!.trim(), term.nextElementSibling!.textContent!.trim()]));
  return { fixture, page, user, title, field, press, type, next, summary };
}

let ahead = 0;
const later = () => void (ahead += 1000);

describe('Onboarding01', () => {
  beforeEach(() => {
    const now = performance.now.bind(performance);
    ahead = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => now() + ahead);
    return () => clock.mockRestore();
  });

  it('opens on the profile, and keeps the later steps out of reach', async () => {
    const { page, title, press } = await open();
    expect(title()).toBe('Tell us who you are');
    expect(page.getByRole('button', { name: 'Profile' }).getAttribute('aria-current')).toBe('step');
    for (const name of ['Goals', 'Team']) expect(page.getByRole('button', { name }).getAttribute('aria-disabled')).toBe('true');
    await press('Continue to step 2');
    expect(title()).toBe('Tell us who you are');
    expect(page.getByText('Enter your name.')).toBeTruthy();
  });

  it('does not take a name of spaces', async () => {
    const { title, type, press } = await open();
    await type('Full name', '   ');
    await press('Continue to step 2');
    expect(title()).toBe('Tell us who you are');
  });

  it('goes through the three steps and shows what was chosen', async () => {
    const { page, title, type, press, next, summary } = await open();
    await type('Full name', 'Ada Lovelace');
    await type('Job title', 'Engineering lead');
    await next('Continue to step 2');
    expect(title()).toBe('What do you want to do first?');

    await press('Track bugs');
    await press('Write docs');
    await next('Continue to step 3');
    expect(title()).toBe('Invite your team');

    await type('Email addresses', 'grace@example.com,');
    await next('Finish setup');
    expect(title()).toBe('Your workspace is ready, Ada Lovelace');
    expect(summary()).toEqual({ 'Job title': 'Engineering lead', Templates: 'Track bugs, Write docs', Invited: 'grace@example.com' });
    for (const name of [/^Profile ?Completed$/, /^Goals ?Completed$/, /^Team ?Completed$/]) expect(page.getByRole('button', { name })).toBeTruthy();
  });

  it('can be finished with the name alone, and keeps the answers on the way back', async () => {
    const { page, field, title, type, press, next, summary } = await open();
    await type('Full name', 'Ada');
    await next('Continue to step 2');
    await press('Set targets');
    await next('Back to step 1');
    expect((field('Full name') as HTMLInputElement).value).toBe('Ada');
    await next('Continue to step 2');
    const chip = page.getByRole('button', { name: 'Set targets' });
    expect(chip.getAttribute('aria-pressed')).toBe('true');
    await press('Set targets');
    await next('Continue to step 3');
    await next('Finish setup');
    expect(title()).toBe('Your workspace is ready, Ada');
    expect(summary()).toEqual({ Templates: 'None yet', Invited: 'Nobody yet' });
  });

  it('stays on the invites while an address is not whole, and takes one that is no tag yet', async () => {
    const { page, field, user, fixture, title, type, next, summary } = await open();
    await type('Full name', 'Ada');
    await next('Continue to step 2');
    await next('Continue to step 3');
    await type('Email addresses', 'grace');
    await next('Finish setup');
    expect(title()).toBe('Invite your team');
    expect(page.getByText('Enter a full email address.')).toBeTruthy();
    expect(field('Email addresses').getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(field('Email addresses'));

    // The error is for the text, so it goes with the first change of it.
    await type('Email addresses', '@');
    expect(page.queryByText('Enter a full email address.', PAGE_TEXT)).toBeNull();
    await user.clear(field('Email addresses'));
    await type('Email addresses', 'grace@example.com, Grace@example.com');
    expect(page.queryByText('Enter a full email address.', PAGE_TEXT)).toBeNull();
    await next('Finish setup');
    expect(summary()['Invited']).toBe('grace@example.com');
  });

  it('drops the error when the text is replaced by an address in one go', async () => {
    const { fixture, page, field, type, next } = await open();
    await type('Full name', 'Ada');
    await next('Continue to step 2');
    await next('Continue to step 3');
    await type('Email addresses', 'grace');
    await next('Finish setup');
    expect(field('Email addresses').getAttribute('aria-invalid')).toBe('true');
    // As a paste does, and as `finish` makes a tag of text: no key is pressed in the field.
    expect((await bridge.agent.act({ steps: [{ ref: 'Email addresses', action: 'setValue', args: [['grace@example.com']] }] })).ok).toBe(true);
    await fixture.whenStable();
    expect(field('Email addresses').getAttribute('aria-invalid')).not.toBe('true');
    expect(page.queryByText('Enter a full email address.', PAGE_TEXT)).toBeNull();
  });

  it('says what the name is for until the error takes its place', async () => {
    const { page, press } = await open();
    const hint = () => page.getByText('This is the only required answer.').nextElementSibling!;
    expect(hint().hasAttribute('hidden')).toBe(true);
    await press('Continue to step 2');
    // The class of the hint hides it beside an error that shows, so both are siblings in this order.
    expect([hint().textContent!.trim(), hint().getAttribute('data-slot'), hint().hasAttribute('hidden')]).toEqual(['Enter your name.', 'field-error', false]);
  });

  // A tag that is made as the mouse goes down can wrap to a new line and move the button away from the click.
  // TokenInput waits for the end of the press.
  it('makes no tag while the mouse is down on a button', async () => {
    const { page, field, user, type, next } = await open();
    await type('Full name', 'Ada');
    await next('Continue to step 2');
    await next('Continue to step 3');
    await type('Email addresses', 'grace@example.com');
    const tags = () => field('Email addresses').closest('[data-slot="field"]')!.querySelectorAll('[data-slot="token-input-token"]').length;
    await user.pointer({ target: page.getByRole('button', { name: 'Back to step 2' }), keys: '[MouseLeft>]' });
    expect(tags()).toBe(0);
    // Released elsewhere, so no button is pressed, and the press is over.
    await user.pointer({ target: document.body, keys: '[/MouseLeft]' });
    await vi.waitFor(() => expect(tags()).toBe(1));
  });

  it('takes a double click on a button as one press', async () => {
    const { user, fixture, page, title, type, next } = await open();
    await type('Full name', 'Ada');
    await user.dblClick(page.getByRole('button', { name: 'Continue to step 2' }));
    await fixture.whenStable();
    // The second click of a person lands on the step that just came in.
    await user.click(page.getByRole('button', { name: 'Continue to step 3' }));
    await fixture.whenStable();
    expect(title()).toBe('What do you want to do first?');
    await user.click(page.getByRole('button', { name: 'Back to step 1' }));
    await fixture.whenStable();
    expect(title()).toBe('What do you want to do first?');
    await next('Continue to step 3');
    expect(title()).toBe('Invite your team');
  });

  it('is agent-ready in every step, and an agent can finish it', async () => {
    const { fixture, title, summary } = await open();
    const check = async (step: string) => expect((await checkAgentReady(bridge, fixture, `onboarding-01, ${step}`)).failures.join("\n"), step).toBe("");
    const act = async (...steps: Parameters<typeof bridge.agent.act>[0]['steps']) => {
      later();
      const result = await bridge.agent.act({ steps });
      expect(result.ok, result.error?.message).toBe(true);
      await fixture.whenStable();
    };
    await check('profile');
    await act({ ref: 'Full name', action: 'setValue', args: ['Ada'] }, { ref: 'Continue to step 2', action: 'press' });
    await check('goals');
    await act({ ref: 'What to do first', action: 'setValue', args: [['docs']] }, { ref: 'Continue to step 3', action: 'press' });
    await check('team');
    await act({ ref: 'Email addresses', action: 'setValue', args: [['grace@example.com']] }, { ref: 'Finish setup', action: 'press' });
    await check('done');
    expect(title()).toBe('Your workspace is ready, Ada');
    expect(summary()).toEqual({ Templates: 'Write docs', Invited: 'grace@example.com' });
  });
});
