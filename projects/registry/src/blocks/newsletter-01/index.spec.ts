// The newsletter-01 block: an address that is added, one that is not, and every control usable by an agent.
// Not covered: the message for an empty field, the shake and the label of the button as it changes,
// which verification/motion/site-blocks.test.ts sees in Chromium.
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { NewsletterForm } from './components/newsletter-form';
import { Newsletter01 } from './index';
import { PAGE_TEXT } from '../../../testing/announcers';

const bridge = probeBridge();
const email = () => screen.getByLabelText<HTMLInputElement>('Email address');
const submit = () => document.querySelector<HTMLButtonElement>('button[type="submit"]')!;
/** The line under the field that shows. */
const note = () => document.querySelector('[aria-live="polite"] [data-slot="action-swap-item"]:not([inert])')!.textContent!.trim();

async function subscribe(request: (email: string) => Promise<void>) {
  const spy = vi.spyOn(NewsletterForm.prototype as unknown as { request: typeof request }, 'request').mockImplementation(request);
  await render(Newsletter01);
  fireEvent.input(email(), { target: { value: 'ada@example.com' } });
  fireEvent.click(submit());
  return spy;
}

describe('newsletter-01', () => {
  afterEach(() => vi.restoreAllMocks());

  it('is agent-ready', async () => {
    const { fixture } = await render(Newsletter01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'newsletter-01')).failures).toEqual([]);
  });

  it('adds the address and says where the link went, until the address changes', async () => {
    const request = await subscribe(() => Promise.resolve());
    await waitFor(() => expect(note()).toBe('Open the link we sent to ada@example.com to confirm.'));
    expect(request.mock.calls).toEqual([['ada@example.com']]);
    expect(submit().getAttribute('aria-disabled')).toBe('true');

    fireEvent.input(email(), { target: { value: 'grace@example.com' } });
    await waitFor(() => expect(note()).toBe('One email a month. Unsubscribe at any time.'));
    expect(submit().getAttribute('aria-disabled')).not.toBe('true');
  });

  it('keeps the address as it is while the request runs', async () => {
    let arrive = () => {};
    await subscribe(() => new Promise((resolve) => (arrive = resolve)));
    await waitFor(() => expect(email().readOnly).toBe(true));
    arrive();
    await waitFor(() => expect(email().readOnly).toBe(false));
    expect(note()).toContain(email().value);
  });

  it('keeps an address that was not added, and says so until it changes', async () => {
    await subscribe(() => Promise.reject(new Error('offline')));
    await screen.findByText(/could not add your address/);
    expect(email().value).toBe('ada@example.com');
    fireEvent.input(email(), { target: { value: 'grace@example.com' } });
    await waitFor(() => expect(screen.queryByText(/could not add your address/, PAGE_TEXT)).toBeNull());
  });
});
