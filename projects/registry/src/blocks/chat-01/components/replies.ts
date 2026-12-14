export interface ChatMessage {
  readonly id: number;
  readonly from: 'you' | 'assistant';
  readonly text: string;
  /** True for a message the chat opens with. It is drawn in its place, with no enter. */
  readonly saved?: boolean;
  /** `writing` while the answer arrives. The other two say how it ended, when it did not end well. */
  readonly state?: 'writing' | 'stopped' | 'failed';
}

/** The people `@` suggests. */
export const PEOPLE: readonly string[] = ['Maya Chen', 'Leo Martin', 'Nora Haddad', 'Sam Okafor'];

/** What the empty chat offers to ask. */
export const SUGGESTIONS: readonly string[] = ['Summarize the last release', 'Draft a reply to a customer', 'Plan the next sprint'];

export const SAVED: readonly ChatMessage[] = [
  { id: 1, from: 'you', text: 'What changed in the last release?', saved: true },
  {
    id: 2,
    from: 'assistant',
    text: 'Version 2.4 went out on Tuesday. It has three changes:\n\n1. The review step shows the delivery date above the button.\n2. The address row has an edit link.\n3. Search is twice as fast on long lists.\n\nTwo bug fixes came with it, both in checkout.',
    saved: true,
  },
  { id: 3, from: 'you', text: '@Maya Chen tested the review step. Did her findings make it in?', saved: true },
  {
    id: 4,
    from: 'assistant',
    text: 'Yes. Both the edit link and the delivery date come from her test with five people. Her recordings are in the project folder.',
    saved: true,
  },
];

const ANSWERS: readonly string[] = [
  'Here is a short version. The release shipped on time, the two checkout bugs are fixed, and search got faster. Nothing is open that blocks the next one.',
  'Here is a draft:\n\nThank you for the report. We found the cause and fixed it in version 2.4, which is out now. Please update and tell us if you still see it.\n\nSay if you want it shorter or more formal.',
  'I would split it in three parts. First the work that others wait for, then the bug fixes, and the new feature last. That leaves two days of room at the end.',
];

const THINK_MS = 900;
const WORD_MS = 28;

/** Ends after `ms`, or as soon as the signal aborts. */
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(done, ms);
    function done() {
      clearTimeout(timer);
      signal.removeEventListener('abort', done);
      resolve();
    }
    signal.addEventListener('abort', done);
  });

/** The saved answer to a message. It names the people the message mentions. */
export function answerTo(prompt: string, turn: number): string {
  const mentioned = PEOPLE.filter((name) => prompt.includes('@' + name));
  const answer = ANSWERS[turn % ANSWERS.length]!;
  return mentioned.length ? answer + '\n\nI will share this with ' + mentioned.join(' and ') + '.' : answer;
}

/**
 * Stands in for your model: it waits, then gives a saved answer a few words at a time. Replace it with a call to
 * your API that yields the text as it arrives, and stop the request when the signal aborts.
 */
export async function* answer(prompt: string, turn: number, signal: AbortSignal): AsyncGenerator<string> {
  await wait(THINK_MS, signal);
  for (const word of answerTo(prompt, turn).split(/(?<=\s)/)) {
    if (signal.aborted) return;
    yield word;
    await wait(WORD_MS, signal);
  }
}

export interface TextPart {
  readonly text: string;
  readonly mention: boolean;
}

const patterns = new WeakMap<readonly string[], RegExp | null>();

/** Finds a mention of one of `people`, the longest name first: "@Sam Okafor" is not "@Sam" and a word. */
function mentionOf(people: readonly string[]): RegExp | null {
  let pattern = patterns.get(people);
  if (pattern === undefined) {
    const names = people
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)
      // A name is text: "C++ Team" and "Ana (QA)" are no patterns.
      .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    pattern = names.length ? new RegExp('(@(?:' + names.join('|') + '))') : null;
    patterns.set(people, pattern);
  }
  return pattern;
}

/** A text cut at each mention of one of `people`, so a message can draw the names apart. */
export function partsOf(text: string, people: readonly string[] = PEOPLE): TextPart[] {
  const mention = mentionOf(people);
  return (mention ? text.split(mention) : [text]).filter(Boolean).map((part) => ({ text: part, mention: !!mention?.test(part) }));
}
