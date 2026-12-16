// The login-04 block: upstream's form, every field named by its label, and agent-ready.
// Not covered: the painted layout, which the parity capture of /view/login-04 judges, and the shake, the
// messages of the browser and the swap of the label, which verification/motion/auth-blocks.test.ts draws.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { LoginForm } from './components/login-form';
import { Login04 } from './index';

const bridge = probeBridge();

/** What a button shows while it does not wait. */
const labelOf = (button: HTMLElement) => (button.querySelector('[data-slot="action-swap-item"]:not([inert])') ?? button).textContent!.trim();
const submit = () => screen.getByRole('button', { name: /Login with email/ });
const fieldOf = (label: string) => screen.getByLabelText(label).closest<HTMLElement>('[data-slot="field"]')!;
/** The text of the page: ui-sdk's live region keeps what it announced for 7 s, as a screen reader hears it. */
const VISIBLE_ONLY = '[data-ui-sdk-announcer], script, style';
/** Stands in for the server. */
const answer = (refusal?: string) => vi.spyOn(LoginForm.prototype as unknown as { request(values: FormData): Promise<string | void> }, 'request').mockResolvedValue(refusal);

afterEach(() => vi.restoreAllMocks());

describe('Login04', () => {
  it('draws the heading, a field for each label and the buttons, in upstream\'s order', async () => {
    await render(Login04);
    expect(screen.getByText('Welcome back')).toBeTruthy();
    for (const label of ['Email', 'Password']) expect(screen.getByLabelText(label).tagName).toBe('INPUT');
    expect(screen.getAllByRole('button').map(labelOf)).toEqual(['Login with email', 'Login with Apple', 'Login with Google', 'Login with Meta']);
  });

  it('sends nothing while a field is empty, and shakes each field', async () => {
    const request = answer();
    const { fixture } = await render(Login04);
    await userEvent.click(submit());
    await fixture.whenStable();
    for (const label of ['Email', 'Password']) {
      expect(fieldOf(label).hasAttribute('data-shake')).toBe(true);
      expect(fieldOf(label).hasAttribute('data-invalid')).toBe(true);
    }
    expect(request).not.toHaveBeenCalled();
  });

  it('sends the values, and shows and shakes a refusal until the value changes', async () => {
    const request = answer('Wrong email or password.');
    const { fixture } = await render(Login04);
    await userEvent.type(screen.getByLabelText('Email'), 'hollis@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'correct horse');
    await userEvent.click(submit());
    await fixture.whenStable();
    expect(Object.fromEntries(request.mock.calls[0]![0])).toEqual({ email: 'hollis@example.com', password: 'correct horse' });
    expect(screen.getByText('Wrong email or password.')).toBeTruthy();
    expect(fieldOf('Password').hasAttribute('data-shake')).toBe(true);
    expect(submit().hasAttribute('data-pending')).toBe(false);

    await userEvent.type(screen.getByLabelText('Password'), 'x');
    await fixture.whenStable();
    expect(screen.queryByText('Wrong email or password.', { ignore: VISIBLE_ONLY })).toBeNull();
  });

  it('says so when the request fails, and can be sent again', async () => {
    const request = answer();
    request.mockRejectedValueOnce(new Error('offline'));
    const { fixture } = await render(Login04);
    await userEvent.type(screen.getByLabelText('Email'), 'hollis@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'correct horse');
    await userEvent.click(submit());
    await fixture.whenStable();
    expect(screen.getByText('We could not log you in. Try again.')).toBeTruthy();
    expect(submit().hasAttribute('data-pending')).toBe(false);
    await userEvent.click(submit());
    await fixture.whenStable();
    expect(request).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('We could not log you in. Try again.', { ignore: VISIBLE_ONLY })).toBeNull();
  });

  it('takes a message away with the first change, and checks again with the next submit', async () => {
    answer();
    const { fixture } = await render(Login04);
    await userEvent.click(submit());
    await fixture.whenStable();
    const field = fieldOf('Email');
    expect(document.activeElement).toBe(screen.getByLabelText('Email'));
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
    const { fixture } = await render(Login04);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'login-04')).failures).toEqual([]);
  });
});
