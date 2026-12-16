// The contact-01 block: a message that is sent, one that does not arrive, and every control usable by an agent.
// Not covered: the messages for an empty field, the shake and the label of the button as it changes,
// which verification/motion/site-blocks.test.ts sees in Chromium.
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { ContactForm } from './components/contact-form';
import { Contact01 } from './index';
import { PAGE_TEXT } from '../../../testing/announcers';

const bridge = probeBridge();
const VALUES = { Name: 'Ada Lovelace', Email: 'ada@example.com', Message: 'Hello' };

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const submit = () => document.querySelector<HTMLButtonElement>('button[type="submit"]')!;

/** Renders the block, fills the form in and sends it. `request` stands in for the request of the form. */
async function send(request: (values: FormData) => Promise<void>) {
  const spy = vi.spyOn(ContactForm.prototype as unknown as { request: typeof request }, 'request').mockImplementation(request);
  await render(Contact01);
  for (const [label, value] of Object.entries(VALUES)) fireEvent.input(field(label), { target: { value } });
  fireEvent.click(submit());
  return spy;
}

describe('contact-01', () => {
  afterEach(() => vi.restoreAllMocks());

  it('is agent-ready', async () => {
    const { fixture } = await render(Contact01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'contact-01')).failures).toEqual([]);
  });

  it('sends the values, empties the form and says where the answer goes, until the next message', async () => {
    const request = await send(() => Promise.resolve());
    await waitFor(() => expect(screen.getByText(/We reply to ada@example.com/).closest('[aria-live="polite"]')).toBeTruthy());
    expect(Object.fromEntries(request.mock.calls[0]![0])).toEqual({ name: VALUES.Name, email: VALUES.Email, message: VALUES.Message });
    for (const label of Object.keys(VALUES)) expect(field(label).value).toBe('');
    expect(submit().getAttribute('aria-disabled')).toBe('true');

    fireEvent.input(field('Name'), { target: { value: 'G' } });
    await waitFor(() => expect(submit().getAttribute('aria-disabled')).not.toBe('true'));
    expect(screen.queryByText(/We reply to ada/, PAGE_TEXT)).toBeNull();
  });

  it('keeps a message that did not arrive, and says so until it changes', async () => {
    await send(() => Promise.reject(new Error('offline')));
    const error = await screen.findByText(/could not send your message/);
    expect(error.closest('[data-slot="field"]')!.contains(submit())).toBe(true);
    for (const [label, value] of Object.entries(VALUES)) expect(field(label).value).toBe(value);
    fireEvent.input(field('Message'), { target: { value: 'Hello again' } });
    await waitFor(() => expect(screen.queryByText(/could not send your message/, PAGE_TEXT)).toBeNull());
  });
});
