import { DestroyRef, computed, inject, signal } from '@angular/core';

// A scripted conversation for the message scroller demos: the reader presses send, the next user
// message is added, and after a pause the assistant reply streams in word by word. It stands in for
// a chat transport, so each demo shows only the scroller.

export interface ChatMessage {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly text: string;
}

export type ChatTurn = readonly [question: string, answer: string];

export interface ScriptedChatOptions {
  /** How many turns are already in the transcript when the demo opens. */
  readonly initialTurns?: number;
  /** The wait between two streamed words, in milliseconds. */
  readonly wordMs?: number;
  /** The wait before the reply starts, in milliseconds. */
  readonly thinkMs?: number;
  /** The prefix of each message id. */
  readonly idPrefix?: string;
}

/** The messages of the first `count` turns, each turn a user message and its reply. */
export function turnMessages(script: readonly ChatTurn[], count: number, idPrefix = 'm'): ChatMessage[] {
  return script.slice(0, count).flatMap(([question, answer], turn) => [
    { id: idPrefix + turn * 2, role: 'user' as const, text: question },
    { id: idPrefix + (turn * 2 + 1), role: 'assistant' as const, text: answer },
  ]);
}

/** Call in an injection context, such as a field initializer of a component. */
export function scriptedChat(script: readonly ChatTurn[], options: ScriptedChatOptions = {}) {
  const { initialTurns = 0, wordMs = 20, thinkMs = 1000, idPrefix = 'm' } = options;
  const initial = turnMessages(script, initialTurns, idPrefix);
  const messages = signal<readonly ChatMessage[]>(initial);
  const busy = signal(false);
  const next = computed<ChatTurn | undefined>(() => script[messages().length / 2]);
  let timer: ReturnType<typeof setTimeout> | undefined;
  inject(DestroyRef).onDestroy(() => clearTimeout(timer));

  const stream = (id: string, words: readonly string[], count: number) => {
    const text = words.slice(0, count).join('');
    messages.update((all) => [...all.filter((message) => message.id !== id), { id, role: 'assistant', text }]);
    if (count === words.length) busy.set(false);
    else timer = setTimeout(() => stream(id, words, count + 1), wordMs);
  };

  return {
    messages: messages.asReadonly(),
    busy: busy.asReadonly(),
    next,
    send() {
      const turn = next();
      if (!turn || busy()) return;
      const index = messages().length;
      busy.set(true);
      messages.update((all) => [...all, { id: idPrefix + index, role: 'user', text: turn[0] }]);
      const words = turn[1].split(/(?<=\s)/);
      timer = setTimeout(() => stream(idPrefix + (index + 1), words, 1), thinkMs);
    },
    reset() {
      clearTimeout(timer);
      busy.set(false);
      messages.set(initial);
    },
  };
}

/** The four turns the streaming demos share. */
export const SUPPORT_SCRIPT: readonly ChatTurn[] = [
  [
    "I'm building a chat for our app and the scroll behavior is driving me nuts. Every time the AI streams a reply, the whole thread jumps around.",
    "That's the classic streaming scroll problem. Wrap your message list in `t0MessageScroller` and turn on `stickToEnd` — the viewport pins to the bottom as tokens arrive, so users always see the latest text land in place.\n\nThe important part: it only follows while the reader is already at the bottom. The moment they scroll up to read something earlier, it backs off and their position is preserved. You get smooth streaming without fighting the user's intent.",
  ],
  [
    'Okay, but when someone sends a new message the view still feels jarring — like the whole conversation reloads from the top.',
    '`t0MessageScrollerItem` fixes that with turn anchoring. Set `scrollAnchor` on the turn that should settle near the top instead of blindly snapping to the document bottom.\n\nIt also leaves a small peek of the previous exchange visible above the anchor, so context isn\'t lost. The reply starts in view without that disorienting jump you get from a plain overflow container.',
  ],
  [
    "And if they've scrolled up to re-read an older answer? I don't want to yank them back down.",
    "You won't. The viewport only follows while it is already pinned to the bottom, so scrolling up is a deliberate opt-out — their place in the thread stays put even as new tokens keep arriving below.\n\nWhen there is content they haven't seen yet, `t0MessageScrollerButton` appears at the bottom of the viewport. One tap jumps them back to the newest message and re-engages the follow. Same pattern as Slack or iMessage: quiet when you're caught up, helpful when you're not.",
  ],
  [
    'Last one — does this work with assistive tech?',
    '`t0MessageScrollerContent` sets `role="log"` and `aria-relevant="additions"` by default, so screen readers announce new messages as they stream in.\n\nThe scroll button is a real `<button>` with an sr-only label, and it\'s removed from the tab order when you\'re already at the bottom — no ghost focus stops.',
  ],
];
