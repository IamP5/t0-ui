// The signup-02 block: upstream's form, every field named by its label, and agent-ready.
// Not covered: the painted layout, which the parity capture of /view/signup-02 judges, and the shake, the
// messages of the browser and the swap of the label, which verification/motion/auth-blocks.test.ts draws.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { SignupForm } from './components/signup-form';
import { Signup02 } from './index';

const bridge = probeBridge();

/** What a button shows while it does not wait. */
const labelOf = (button: HTMLElement) => (button.querySelector('[data-slot="action-swap-item"]:not([inert])') ?? button).textContent!.trim();
const submit = () => screen.getByRole('button', { name: /Create Account/ });
const fieldOf = (label: string) => screen.getByLabelText(label).closest<HTMLElement>('[data-slot="field"]')!;
/** The text of the page: ui-sdk's live region keeps what it announced for 7 s, as a screen reader hears it. */
const VISIBLE_ONLY = '[data-ui-sdk-announcer], script, style';
/** Stands in for the server. */
const answer = (refusal?: string) => vi.spyOn(SignupForm.prototype as unknown as { request(values: FormData): Promise<string | void> }, 'request').mockResolvedValue(refusal);

afterEach(() => vi.restoreAllMocks());

describe('Signup02', () => {
  it('draws the heading, a field for each label and the buttons, in upstream\'s order', async () => {
    await render(Signup02);
    expect(screen.getByText('Create your account')).toBeTruthy();
    for (const label of ['Full Name', 'Email', 'New Password', 'Confirm Password']) expect(screen.getByLabelText(label).tagName).toBe('INPUT');
    expect(screen.getAllByRole('button').map(labelOf)).toEqual(['Create Account', 'Sign up with GitHub']);
  });

  it('sends nothing while a field is empty, and shakes each field', async () => {
    const request = answer();
    const { fixture } = await render(Signup02);
    await userEvent.click(submit());
    await fixture.whenStable();
    for (const label of ['Full Name', 'Email', 'New Password', 'Confirm Password']) {
      expect(fieldOf(label).hasAttribute('data-shake')).toBe(true);
      expect(fieldOf(label).hasAttribute('data-invalid')).toBe(true);
    }
    expect(request).not.toHaveBeenCalled();
  });

  it('sends the values, and shows and shakes a refusal until the value changes', async () => {
    const request = answer('That email has an account.');
    const { fixture } = await render(Signup02);
    await userEvent.type(screen.getByLabelText('Full Name'), 'Hollis');
    await userEvent.type(screen.getByLabelText('Email'), 'hollis@example.com');
    await userEvent.type(screen.getByLabelText('New Password'), 'correct horse');
    await userEvent.type(screen.getByLabelText('Confirm Password'), 'correct horse');
    await userEvent.click(submit());
    await fixture.whenStable();
    expect(Object.fromEntries(request.mock.calls[0]![0])).toEqual({ name: 'Hollis', email: 'hollis@example.com', password: 'correct horse', 'confirm-password': 'correct horse' });
    expect(screen.getByText('That email has an account.')).toBeTruthy();
    expect(fieldOf('Email').hasAttribute('data-shake')).toBe(true);
    expect(submit().hasAttribute('data-pending')).toBe(false);

    await userEvent.type(screen.getByLabelText('Email'), 'x');
    await fixture.whenStable();
    expect(screen.queryByText('That email has an account.', { ignore: VISIBLE_ONLY })).toBeNull();
  });

  it('refuses a password that is repeated wrong, and takes the person there', async () => {
    const request = answer();
    const { fixture } = await render(Signup02);
    await userEvent.type(screen.getByLabelText('Full Name'), 'Hollis');
    await userEvent.type(screen.getByLabelText('Email'), 'hollis@example.com');
    await userEvent.type(screen.getByLabelText('New Password'), 'correct horse');
    await userEvent.type(screen.getByLabelText('Confirm Password'), 'correct house');
    await userEvent.click(submit());
    await fixture.whenStable();
    expect(screen.getByText('The passwords do not match.')).toBeTruthy();
    expect(fieldOf('Confirm Password').hasAttribute('data-shake')).toBe(true);
    expect(document.activeElement).toBe(screen.getByLabelText('Confirm Password'));
    expect(request).not.toHaveBeenCalled();
  });

  it('says so when the request fails, and can be sent again', async () => {
    const request = answer();
    request.mockRejectedValueOnce(new Error('offline'));
    const { fixture } = await render(Signup02);
    await userEvent.type(screen.getByLabelText('Full Name'), 'Hollis');
    await userEvent.type(screen.getByLabelText('Email'), 'hollis@example.com');
    await userEvent.type(screen.getByLabelText('New Password'), 'correct horse');
    await userEvent.type(screen.getByLabelText('Confirm Password'), 'correct horse');
    await userEvent.click(submit());
    await fixture.whenStable();
    expect(screen.getByText('We could not create your account. Try again.')).toBeTruthy();
    expect(submit().hasAttribute('data-pending')).toBe(false);
    await userEvent.click(submit());
    await fixture.whenStable();
    expect(request).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('We could not create your account. Try again.', { ignore: VISIBLE_ONLY })).toBeNull();
  });

  it('takes a message away with the first change, and checks again with the next submit', async () => {
    answer();
    const { fixture } = await render(Signup02);
    await userEvent.click(submit());
    await fixture.whenStable();
    const field = fieldOf('Email');
    expect(document.activeElement).toBe(screen.getByLabelText('Full Name'));
    for (const key of ['h', 'o']) {
      await userEvent.type(screen.getByLabelText('Email'), key);
      await fixture.whenStable();
      expect(field.hasAttribute('data-invalid')).toBe(false);
    }
    await userEvent.click(submit());
    await fixture.whenStable();
    expect(field.hasAttribute('data-invalid')).toBe(true);
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(Signup02);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'signup-02')).failures).toEqual([]);
  });
});
