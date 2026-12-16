// The chat-01 block: a message goes to the end and its answer arrives in pieces, the field sends on Enter and
// suggests people, one button sends and stops, and a new chat starts empty.
// Not covered: the enter of a row, the dots, the place the view scrolls to and the list at the caret, which need a
// layout. jsdom opens the list only with Ctrl+Space, because it has no trusted input event.
import { fireEvent, render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Chat } from './components/chat';
import { PEOPLE, answer, answerTo, partsOf } from './components/replies';
import { Chat01 } from './index';
import { PAGE_TEXT } from '../../../testing/announcers';

const bridge = probeBridge();

type Reply = (prompt: string, turn: number, signal: AbortSignal) => AsyncIterable<string>;
const replyWith = (reply: Reply) => vi.spyOn(Chat.prototype as unknown as { reply: Reply }, 'reply').mockImplementation(reply);

/** A step of an answer that waits until the test lets it go on. */
const gate = () => {
  let open!: () => void;
  const closed = new Promise<void>((resolve) => (open = resolve));
  return { closed, open };
};

/** The row of the answer comes one render after the message, so a test waits for its dots. */
const answering = () => vi.waitFor(() => expect(screen.getByRole('log').querySelector('[data-slot=message-scroller-item]:last-child .sr-only')!.textContent).toBe('Assistant'));

const open = async () => {
  const view = await render(Chat01);
  await view.fixture.whenStable();
  const log = () => screen.getByRole('log', { name: 'Conversation' });
  /** Who said what, in order. The dots count as an empty text. */
  const rows = () =>
    [...log().querySelectorAll<HTMLElement>('[data-slot=message]')].map((row) => [
      row.querySelector('.sr-only')!.textContent,
      row.querySelector('[data-slot=bubble-content]')?.textContent?.trim() ?? '',
    ]);
  const field = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Message' });
  return { ...view, log, rows, field };
};

// jsdom has no Element.scrollTo, which ui-sdk's scroll area calls to open the conversation at its end.
const scrollTo = Element.prototype.scrollTo;
beforeAll(() => {
  Element.prototype.scrollTo ??= function () {} as Element['scrollTo'];
});
afterAll(() => {
  Element.prototype.scrollTo = scrollTo;
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('Chat01', () => {
  it('opens with the saved messages in their places, and names who wrote each', async () => {
    const { rows, log, container } = await open();
    expect(rows().map(([who]) => who)).toEqual(['You', 'Assistant', 'You', 'Assistant']);
    expect(rows()[0]![1]).toBe('What changed in the last release?');
    expect(log().getAttribute('aria-busy')).toBe('false');
    expect(container.querySelector('[data-starting-style]')).toBeNull();
    // The region around the log has another name, so each is found by its own.
    expect(screen.getByRole('region', { name: 'Messages' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Assistant' })).toBeTruthy();
  });

  it('sends on Enter, shows that an answer is on its way, and writes it as it arrives', async () => {
    const first = gate();
    const rest = gate();
    const asked = replyWith(async function* () {
      await first.closed;
      yield 'It shipped ';
      await rest.closed;
      yield 'on Tuesday.';
    });
    const { rows, field, log } = await open();
    const writing = () => screen.queryByText('Writing an answer');
    expect(writing()).toBeNull();
    await userEvent.type(field(), '  When did it ship? {Enter}');
    await answering();
    expect(asked).toHaveBeenCalledWith('When did it ship?', 2, expect.any(AbortSignal));
    expect(rows().slice(4)).toEqual([
      ['You', 'When did it ship?'],
      ['Assistant', ''],
    ]);
    // A status beside the log says so, because the log holds back what it has to say while it is busy.
    expect(writing()!.getAttribute('role')).toBe('status');
    expect(log().contains(writing())).toBe(false);
    expect(log().getAttribute('aria-busy')).toBe('true');
    expect(field().value).toBe('');
    expect(document.activeElement).toBe(field());
    expect(screen.getByRole('button', { name: 'Stop' }).hasAttribute('aria-disabled')).toBe(false);

    // A log tells a screen reader of what is added to it, and not of words written into a row that is there. So
    // the words that arrive are hidden from it, and the whole answer is added when it ends.
    const added: string[] = [];
    const additions = new MutationObserver((changes) => {
      for (const { addedNodes } of changes) for (const node of addedNodes) if (node instanceof HTMLElement && !node.closest('[aria-hidden]')) added.push(node.textContent!.trim());
    });
    additions.observe(log(), { childList: true, subtree: true });
    first.open();
    await vi.waitFor(() => expect(rows().at(-1)).toEqual(['Assistant', 'It shipped']));
    expect(within(log()).getByText('It shipped').closest('[aria-hidden=true]')).not.toBeNull();
    expect(log().getAttribute('aria-busy')).toBe('true');
    rest.open();
    await vi.waitFor(() => expect(rows().at(-1)).toEqual(['Assistant', 'It shipped on Tuesday.']));
    await vi.waitFor(() => expect(log().getAttribute('aria-busy')).toBe('false'));
    additions.disconnect();
    expect(added).toEqual(['It shipped on Tuesday.']);
    expect(within(log()).getByText('It shipped on Tuesday.').closest('[aria-hidden]')).toBeNull();
    expect(writing()).toBeNull();
    expect(screen.getByRole('button', { name: 'Send' }).getAttribute('aria-disabled')).toBe('true');
    expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull();
  });

  it('starts a line on Shift+Enter, and sends no empty message', async () => {
    const asked = replyWith(async function* () {
      yield 'Yes.';
    });
    const { fixture, rows, field } = await open();
    expect(screen.getByRole('button', { name: 'Send' }).getAttribute('aria-disabled')).toBe('true');
    await userEvent.type(field(), '   {Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await fixture.whenStable();
    expect(asked).not.toHaveBeenCalled();
    await userEvent.clear(field());
    await userEvent.type(field(), 'One{Shift>}{Enter}{/Shift}Two');
    expect(field().value).toBe('One\nTwo');
    expect(rows()).toHaveLength(4);
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await vi.waitFor(() => expect(asked).toHaveBeenCalledTimes(1));
    expect(rows()[4]).toEqual(['You', 'One\nTwo']);
    expect(document.activeElement).toBe(field());
  });

  it('writes a suggested person on Enter and sends on the next one, and draws the mention apart', async () => {
    const asked = replyWith(async function* () {
      yield 'Yes.';
    });
    const { fixture, rows, field, log } = await open();
    const user = userEvent.setup();
    await user.click(field());
    await user.keyboard('Tell @');
    await user.keyboard('{Control>} {/Control}');
    await settle();
    expect(screen.getAllByRole('option').map((option) => option.textContent!.trim())).toEqual([...PEOPLE]);
    await user.keyboard('Le');
    await settle();
    await user.keyboard('{Enter}');
    await settle();
    await fixture.whenStable();
    expect(field().value).toBe('Tell @Leo Martin ');
    expect(asked).not.toHaveBeenCalled();
    expect(rows()).toHaveLength(4);

    await user.keyboard('about it{Enter}');
    await vi.waitFor(() => expect(asked).toHaveBeenCalledWith('Tell @Leo Martin about it', 2, expect.any(AbortSignal)));
    expect(rows()[4]).toEqual(['You', 'Tell @Leo Martin about it']);
    const mention = within(log()).getAllByText('@Leo Martin').at(-1)!;
    expect(mention.classList).toContain('font-semibold');
  });

  it('opens the list of people from the button, after a space when the caret is behind a word', async () => {
    const { field } = await open();
    const user = userEvent.setup();
    await user.click(field());
    await user.keyboard('Ask');
    await user.click(screen.getByRole('button', { name: 'Mention someone' }));
    await settle();
    expect(field().value).toBe('Ask @');
    expect(screen.getAllByRole('option')).toHaveLength(PEOPLE.length);
    expect(document.activeElement).toBe(field());
  });

  it('stops an answer with the button that sent it, which keeps the focus, and keeps what was written', async () => {
    const first = gate();
    const never = gate();
    let stopped: AbortSignal | undefined;
    replyWith(async function* (_prompt, _turn, signal) {
      stopped = signal;
      await first.closed;
      yield 'It shipped ';
      await never.closed;
      yield 'on Tuesday.';
    });
    const { fixture, rows, field, log } = await open();
    await userEvent.type(field(), 'When did it ship?');
    const button = screen.getByRole('button', { name: 'Send' });
    await userEvent.click(button);
    await answering();
    first.open();
    await vi.waitFor(() => expect(rows().at(-1)).toEqual(['Assistant', 'It shipped']));
    // Enter sends nothing while an answer arrives, and keeps the text.
    await userEvent.type(field(), 'And then?{Enter}');
    expect(field().value).toBe('And then?');
    expect(rows()).toHaveLength(6);

    expect(button.getAttribute('aria-label')).toBe('Stop');
    button.focus();
    await userEvent.keyboard('{Enter}');
    await fixture.whenStable();
    expect(stopped!.aborted).toBe(true);
    expect(log().getAttribute('aria-busy')).toBe('false');
    expect(within(log()).getByText('Stopped').getAttribute('data-slot')).toBe('message-footer');
    expect(document.activeElement).toBe(button);
    expect(button.getAttribute('aria-label')).toBe('Send');
    // What comes after the stop is not written.
    never.open();
    await settle();
    await fixture.whenStable();
    expect(rows().at(-1)).toEqual(['Assistant', 'It shipped']);
  });

  it('does not stop an answer with the second click of a double click on Send', async () => {
    let now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    replyWith(async function* () {
      await gate().closed;
    });
    const { fixture, field, log } = await open();
    await userEvent.type(field(), 'When did it ship?');
    const button = screen.getByRole('button', { name: 'Send' });
    await userEvent.click(button);
    await answering();
    // The browser counts the second click of a double click as 2.
    now += 300;
    fireEvent.click(button, { detail: 2 });
    await fixture.whenStable();
    expect(log().getAttribute('aria-busy')).toBe('true');
    expect(within(log()).queryByText('Stopped', PAGE_TEXT)).toBeNull();
    // After that time it is a click of its own, whatever its count.
    now += 200;
    fireEvent.click(button, { detail: 2 });
    await fixture.whenStable();
    expect(log().getAttribute('aria-busy')).toBe('false');
    expect(within(log()).getByText('Stopped').getAttribute('data-slot')).toBe('message-footer');
  });

  it('stops an answer with a first click on Stop, however soon it comes after the send', async () => {
    let now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    replyWith(async function* () {
      await gate().closed;
    });
    const { fixture, field, log } = await open();
    await userEvent.type(field(), 'When did it ship?{Enter}');
    await answering();
    now += 100;
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }), { detail: 1 });
    await fixture.whenStable();
    expect(log().getAttribute('aria-busy')).toBe('false');
    expect(within(log()).getByText('Stopped')).toBeTruthy();
  });

  it('gives a message its "Stopped" line when it is stopped before the row of its answer is there', async () => {
    const asked = replyWith(async function* () {
      yield 'Too late.';
    });
    const { fixture, rows, log } = await open();
    const chat = fixture.debugElement.query((node) => node.componentInstance instanceof Chat).componentInstance as unknown as { send(text: string): Promise<void>; stop(): void };
    const sent = chat.send('When did it ship?');
    chat.stop();
    await sent;
    await fixture.whenStable();
    expect(asked).not.toHaveBeenCalled();
    expect(rows().slice(4)).toEqual([
      ['You', 'When did it ship?'],
      ['Assistant', ''],
    ]);
    expect(within(log()).getByText('Stopped').getAttribute('data-slot')).toBe('message-footer');
    expect(log().getAttribute('aria-busy')).toBe('false');
  });

  it('says so when no answer comes, and takes the next message', async () => {
    const asked = replyWith(async function* () {
      throw new Error('offline');
    });
    const { rows, field, log } = await open();
    await userEvent.type(field(), 'Hello{Enter}');
    await vi.waitFor(() => expect(within(log()).getByText('No answer came. Send your message again.')).toBeTruthy());
    expect(log().getAttribute('aria-busy')).toBe('false');
    // A message with no text draws no empty bubble, and its line starts where an answer does.
    expect(log().querySelectorAll('[data-slot=message]')[5]!.querySelector('[data-slot=bubble]')).toBeNull();
    expect(within(log()).getByText('No answer came. Send your message again.').classList).toContain('px-0');
    // The field has the message again, so one press sends it.
    expect(field().value).toBe('Hello');
    await userEvent.type(field(), '{Enter}');
    await vi.waitFor(() => expect(asked).toHaveBeenCalledTimes(2));
    expect(asked).toHaveBeenLastCalledWith('Hello', 3, expect.any(AbortSignal));
    await vi.waitFor(() => expect(rows()).toHaveLength(8));
  });

  it('counts an answer that ends with no text as none, and keeps a draft that was written while it waited', async () => {
    const end = gate();
    replyWith(async function* () {
      await end.closed;
    });
    const { rows, field, log } = await open();
    await userEvent.type(field(), 'Hello{Enter}');
    await answering();
    await userEvent.type(field(), 'And then?');
    end.open();
    await vi.waitFor(() => expect(within(log()).getByText('No answer came. Send your message again.')).toBeTruthy());
    expect(rows().at(-1)).toEqual(['Assistant', '']);
    expect(log().getAttribute('aria-busy')).toBe('false');
    expect(field().value).toBe('And then?');
  });

  it('starts a new chat empty with the focus in the field, and sends a suggestion from there', async () => {
    const first = gate();
    let stopped: AbortSignal | undefined;
    const asked = replyWith(async function* (_prompt, _turn, signal) {
      stopped ??= signal;
      await first.closed;
      yield 'Done.';
    });
    const { fixture, rows, field } = await open();
    await userEvent.type(field(), 'Hello{Enter}');
    await answering();
    const fresh = screen.getByRole('button', { name: 'New chat' });
    await userEvent.click(fresh);
    await fixture.whenStable();
    // The answer that was on its way is stopped, and nothing of it comes back.
    expect(stopped!.aborted).toBe(true);
    expect(screen.queryByRole('log')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Start a new chat' })).toBeTruthy();
    expect(document.activeElement).toBe(field());
    expect(fresh.getAttribute('aria-disabled')).toBe('true');
    // One under the other at every width. Side by side they wrap as two and one.
    expect(screen.getByRole('button', { name: 'Plan the next sprint' }).parentElement!.classList).toContain('flex-col');

    await userEvent.click(screen.getByRole('button', { name: 'Plan the next sprint' }));
    await vi.waitFor(() => expect(asked).toHaveBeenLastCalledWith('Plan the next sprint', 0, expect.any(AbortSignal)));
    expect(document.activeElement).toBe(field());
    expect(screen.queryByRole('heading', { name: 'Start a new chat' })).toBeNull();
    first.open();
    await vi.waitFor(() =>
      expect(rows()).toEqual([
        ['You', 'Plan the next sprint'],
        ['Assistant', 'Done.'],
      ]),
    );
    // A message that comes after the chat opened plays its enter, and so has the classes of one.
    expect(screen.getByRole('log').querySelector('[data-slot=message-scroller-item]')!.classList).toContain('motion-presence');
  });

  it('is agent-ready, with messages, while an answer arrives and empty', async () => {
    const first = gate();
    replyWith(async function* () {
      await first.closed;
    });
    const { fixture, field } = await open();
    expect((await checkAgentReady(bridge, fixture, 'chat-01')).failures).toEqual([]);
    await userEvent.type(field(), 'Hello{Enter}');
    await answering();
    expect((await checkAgentReady(bridge, fixture, 'chat-01 while it answers')).failures).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'New chat' }));
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'chat-01 empty')).failures).toEqual([]);
  });
});

describe('the saved answers of chat-01', () => {
  it('names the people a message mentions', () => {
    expect(answerTo('Tell @Maya Chen and @Sam Okafor', 0)).toMatch(/I will share this with Maya Chen and Sam Okafor\.$/);
    expect(answerTo('Tell Maya', 0)).not.toContain('share this');
    expect(answerTo('a', 0)).not.toBe(answerTo('a', 1));
  });

  it('cuts a text at each mention of a known person', () => {
    expect(partsOf('Ask @Leo Martin, not @Someone Else')).toEqual([
      { text: 'Ask ', mention: false },
      { text: '@Leo Martin', mention: true },
      { text: ', not @Someone Else', mention: false },
    ]);
    expect(partsOf('')).toEqual([]);
  });

  it('takes a name as text and the longest name first, from the list it is given', () => {
    const mentions = (text: string, people: string[]) =>
      partsOf(text, people)
        .filter(({ mention }) => mention)
        .map(({ text }) => text);
    expect(mentions('Ask @C++ Team and @Ana (QA) now', ['C++ Team', 'Ana (QA)'])).toEqual(['@C++ Team', '@Ana (QA)']);
    expect(partsOf('Tell @Sam Okafor', ['Sam', 'Sam Okafor'])).toEqual([
      { text: 'Tell ', mention: false },
      { text: '@Sam Okafor', mention: true },
    ]);
    expect(mentions('Tell @Sam O.', ['Sam', 'Sam Okafor'])).toEqual(['@Sam']);
    expect(partsOf('Ask @Leo Martin', [])).toEqual([{ text: 'Ask @Leo Martin', mention: false }]);
  });

  it('gives the answer in pieces after a wait, and ends when the request is stopped', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const request = new AbortController();
    const pieces: string[] = [];
    const done = (async () => {
      for await (const piece of answer('Hello', 0, request.signal)) pieces.push(piece);
    })();
    await vi.advanceTimersByTimeAsync(800);
    expect(pieces).toEqual([]);
    await vi.advanceTimersByTimeAsync(110);
    expect(pieces).toEqual(['Here ']);
    await vi.advanceTimersByTimeAsync(60);
    expect(pieces.join('')).toBe('Here is a ');
    request.abort();
    await done;
    expect(pieces.join('')).toBe('Here is a ');
    expect(vi.getTimerCount()).toBe(0);
  });
});
