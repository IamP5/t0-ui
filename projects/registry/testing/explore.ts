// K4: explores every state of a real, composed component that a list of steps can reach, breadth
// first, and checks invariants and a reference model in each. Runs in jsdom under `ng test registry`.
//
// How it stays exact: every (state, step) pair starts from a fresh mount and replays the shortest
// list of steps that reached the state. Time is faked, `Date` and `performance` included, so a step
// always sees the same clock: after each step the explorer advances SETTLE_MS, which covers ui-sdk's
// timer and two frames. A `wait` step advances further, so delays (a tooltip, a typeahead reset)
// are states too, not sleeps. Two things would otherwise outlive a mount, and the explorer resets
// both: BETWEEN_MOUNTS_MS pass before each mount, and each mount starts with the pointer away.
//
// What a pass covers: the states reachable with the given steps from the given fixture, to the
// stated bound, in jsdom. Not covered: layout, positioning and collision, the top layer, real
// focus rings, CSS that hides, animation frames in between (getAnimations is stubbed empty).
import userEvent from '@testing-library/user-event';
import { onTestFinished } from 'vitest';

import { describe as describeElement, isHidden, type Invariant } from './invariants';
import { forkMounts, unmount } from './mount';

/** Timers and two animation frames that ui-sdk schedules after an event, as its own `settle()` waits for. */
export const SETTLE_MS = 50;

/**
 * The fake time that passes between two mounts. ui-sdk keeps some times for the whole page, such as
 * when the last tooltip closed, which opens the next one at once for 400ms. A minute is longer
 * than any such window, so a mount never sees what the mount before it did.
 */
export const BETWEEN_MOUNTS_MS = 60_000;

// jsdom has no layout: every box is empty and sits at the origin. So the pointer is on an element
// at the origin, and away from every part at a point far from it. ui-sdk reads the coordinates to
// tell whether the pointer left a hover-opened popup and its trigger.
const ON = { clientX: 0, clientY: 0 };
const AWAY = { clientX: 500, clientY: 500 };

export interface Step {
  /** Shown in a counterexample, and given to the reference model. `press …` marks a key. */
  readonly name: string;
  /** Leave out to run in every state. A click on an element that is hidden is not possible. */
  enabled?(body: HTMLElement): boolean;
  run(user: ReturnType<typeof userEvent.setup>, body: HTMLElement): Promise<void>;
}

const KEYS: Readonly<Record<string, string>> = { Space: ' ' };

/** A key on the focused element: `Enter`, `Space`, `Escape`, `ArrowDown`, `Home`, `Tab`, `Shift+Tab`, or a character. */
export const press = (key: string): Step => ({
  name: `press ${key}`,
  run: async (user) => {
    if (key === 'Tab') await user.tab();
    else if (key === 'Shift+Tab') await user.tab({ shift: true });
    else await user.keyboard(key.length === 1 ? key : (KEYS[key] ?? `{${key}}`));
  },
});

type Find = (body: HTMLElement) => Element | null | undefined;
const shown = (find: Find) => (body: HTMLElement) => {
  const element = find(body);
  return !!element && element.isConnected && !isHidden(element);
};

/** A click on the element `find` returns. Possible only while that element is on the page and not hidden. */
export const click = (label: string, find: Find): Step => ({
  name: `click ${label}`,
  enabled: shown(find),
  run: async (user, body) => {
    const on = { target: find(body)!, coords: ON };
    await user.pointer([on, { keys: '[MouseLeft]', ...on }]);
  },
});

/** The pointer moves onto the element `find` returns. */
export const hover = (label: string, find: Find): Step => ({
  name: `hover ${label}`,
  enabled: shown(find),
  run: async (user, body) => user.pointer({ target: find(body)!, coords: ON }),
});

/** The pointer leaves the element `find` returns, for a point on the page far from every part. */
export const unhover = (label: string, find: Find): Step => ({
  name: `unhover ${label}`,
  enabled: shown(find),
  run: async (user, body) => user.pointer({ target: body, coords: AWAY }),
});

/** A click on the page outside every part: on the body itself, far from every part. */
export const clickOutside = (): Step => ({
  name: 'click outside',
  run: async (user, body) => {
    const away = { target: body, coords: AWAY };
    await user.pointer([away, { keys: '[MouseLeft]', ...away }]);
  },
});

/** Time passes. The explorer fakes the clock, so this costs nothing and always lands the same. */
export const wait = (ms: number): Step => ({
  name: `wait ${ms}ms`,
  run: async () => {
    await vi.advanceTimersByTimeAsync(ms);
  },
});

// ---- Reading a state ---------------------------------------------------------------------

const STATE_ATTRIBUTES = [
  'aria-expanded', 'aria-selected', 'aria-checked', 'aria-pressed', 'aria-current', 'aria-disabled',
  'aria-modal', 'aria-invalid', 'aria-orientation', 'aria-valuenow', 'aria-busy',
  'data-open', 'data-closed', 'data-checked', 'data-unchecked', 'data-selected', 'data-highlighted',
  'data-active', 'data-disabled', 'data-pressed', 'data-orientation', 'data-state', 'tabindex',
] as const;
const REFERENCE_ATTRIBUTES = ['aria-controls', 'aria-labelledby', 'aria-describedby', 'aria-activedescendant'] as const;
const NOTED = 'button,a[href],input,select,textarea,[role],[data-slot],[tabindex]';

/**
 * The page as assistive tech and the keyboard see it, with nothing that differs between two
 * mounts of the same state: every shown element with a role, a data-slot or a tab stop, its state
 * attributes, what its ARIA references resolve to, its value, and where focus is. Generated ids are
 * replaced by what they point to.
 */
export function ariaSnapshot(body: HTMLElement): string {
  const active = body.ownerDocument.activeElement;
  const lines: string[] = [];
  for (const element of body.querySelectorAll(NOTED)) {
    if (isHidden(element)) continue;
    const parts = [describeElement(element)];
    for (const name of STATE_ATTRIBUTES) {
      if (element.hasAttribute(name)) parts.push(`${name}=${element.getAttribute(name)}`);
    }
    for (const name of REFERENCE_ATTRIBUTES) {
      const ids = element.getAttribute(name);
      if (ids === null) continue;
      const targets = ids.split(/\s+/).filter(Boolean).map((id) => {
        const target = body.ownerDocument.getElementById(id);
        return target ? describeElement(target) : 'MISSING';
      });
      parts.push(`${name}->${targets.join('+')}`);
    }
    if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) parts.push(`value=${element.value}`);
    if (element === active) parts.push('FOCUS');
    lines.push(parts.join(' '));
  }
  if (active === body || !active) lines.push('FOCUS on the page body');
  return lines.join('\n');
}

// ---- The search --------------------------------------------------------------------------

/** A small model of what the component should do, written without looking at the DOM. */
export interface Model<S> {
  readonly initial: S;
  /** The state after `step`, given the state before. Return `state` itself for a step that changes nothing. */
  next(state: S, step: string): S;
  /** The same shape, read from the real page. */
  view(body: HTMLElement): S;
}

export interface Exploration<S = unknown> {
  readonly component: string;
  /** Renders the fixture from nothing. Called once per (state, step) pair. */
  mount(): Promise<unknown>;
  /** Steps run after every mount and before the search, such as `press('Tab')` to put focus on the trigger. */
  readonly start?: readonly Step[];
  readonly steps: readonly Step[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly invariants: readonly Invariant<any>[];
  readonly model?: Model<S>;
  /** What makes two states the same. Defaults to `ariaSnapshot`. */
  observe?(body: HTMLElement): string;
  /** The search stops expanding at this depth or state count, and the result says so. */
  readonly bound?: { readonly depth?: number; readonly states?: number };
}

export interface Violation {
  /** The invariant's name, `reference model`, or `NONDETERMINISTIC` for a harness fault. */
  readonly rule: string;
  readonly message: string;
  /** The steps from a fresh mount that show it, the last one included. */
  readonly trace: readonly string[];
}

export interface ExploreResult {
  readonly kind: 'K4';
  readonly component: string;
  readonly states: number;
  readonly transitions: number;
  /** The longest shortest path to a state. */
  readonly depth: number;
  /** False when a bound stopped the search before every reachable state was expanded. */
  readonly complete: boolean;
  /** True when a fork of a real part was rendered: the run is a fail proof, not the rule. */
  readonly forked: boolean;
  readonly violations: readonly Violation[];
  readonly failures: readonly string[];
  /** One line: what was covered and to what bound. */
  readonly summary: string;
  /** Every state and transition found, for reading while a rule is written. Not a thing to assert on. */
  readonly graph: string;
}

const DEFAULT_BOUND = { depth: 8, states: 400 };

// The fake clock of one search starts where the clock before it stopped, real or fake. A time that
// ui-sdk kept for the page is then never in the future, in this search or the next one in the file.
const reached = { performance: 0, date: 0 };
function startFakeClock(): void {
  reached.performance = Math.max(reached.performance, performance.now());
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'Date', 'performance'],
  });
  const behind = reached.performance - performance.now();
  if (behind > 0) vi.advanceTimersByTime(behind);
  if (Date.now() < reached.date) vi.setSystemTime(reached.date);
}
async function stopFakeClock(): Promise<void> {
  // ui-sdk may still have timers and frames to run. Dropped, they would leave it waiting in a later test.
  unmount();
  await vi.runOnlyPendingTimersAsync();
  reached.performance = performance.now();
  reached.date = Date.now();
  vi.useRealTimers();
}
const MAX_VIOLATIONS = 10;

export async function explore<S>(config: Exploration<S>): Promise<ExploreResult> {
  const forksBefore = forkMounts.count;
  const body = document.body;
  const bound = { ...DEFAULT_BOUND, ...config.bound };
  const observe = config.observe ?? ariaSnapshot;
  const violations: Violation[] = [];
  const reported = new Set<string>();
  const violate = (rule: string, message: string, trace: readonly string[]) => {
    const key = `${rule}|${message}`;
    if (reported.has(key)) return;
    reported.add(key);
    violations.push({ rule, message, trace });
  };
  const keyOf = (model: S | undefined) => `${observe(body)}\n#model ${JSON.stringify(model)}`;

  // A test that times out does not stop this search: vitest goes on to the next test while the
  // search still drives the page and holds the fake clock. So the end of the test stops the search
  // at its next mount, and the next test waits until the clock is restored and the page is empty.
  let stopped = false;
  let settled!: () => void;
  const finished = new Promise<void>((resolve) => (settled = resolve));
  onTestFinished(async () => {
    stopped = true;
    await finished;
  });

  startFakeClock();
  const user = userEvent.setup({ delay: null, pointerEventsCheck: 0, advanceTimers: (ms) => vi.advanceTimersByTimeAsync(ms) });
  const settle = () => vi.advanceTimersByTimeAsync(SETTLE_MS);
  const run = async (step: Step) => {
    await step.run(user, body);
    await settle();
  };
  /** A fresh mount brought to the state `trace` reaches. Returns the model state there. */
  const reach = async (trace: readonly Step[]): Promise<S | undefined> => {
    if (stopped) throw new Error(`K4 ${config.component}: the test ended before the search did, so the search stopped`);
    unmount();
    await vi.advanceTimersByTimeAsync(BETWEEN_MOUNTS_MS);
    await config.mount();
    await settle();
    await user.pointer({ target: body, coords: AWAY });
    await settle();
    for (const step of config.start ?? []) await run(step);
    let model = config.model?.initial;
    for (const step of trace) {
      await run(step);
      if (config.model) model = config.model.next(model as S, step.name);
    }
    return model;
  };
  const inspect = (step: string | undefined, memos: readonly unknown[], model: S | undefined, trace: readonly string[]) => {
    config.invariants.forEach((invariant, index) => {
      const message = invariant.check({ body, step, memo: memos[index] });
      if (message) violate(invariant.name, message, trace);
    });
    if (config.model) {
      const seen = JSON.stringify(config.model.view(body));
      const expected = JSON.stringify(model);
      if (seen !== expected) violate('reference model', `the model expects ${expected}, the page shows ${seen}`, trace);
    }
  };

  interface Node {
    readonly key: string;
    readonly trace: readonly Step[];
  }
  const seen = new Map<string, Node>();
  const ids = new Map<string, number>();
  const idOf = (key: string) => ids.get(key) ?? (ids.set(key, ids.size), ids.size - 1);
  const edges: string[] = [];
  const frontier: Node[] = [];
  let transitions = 0;
  let depth = 0;
  let complete = true;

  try {
    const first = keyOf(await reach([]));
    inspect(undefined, [], config.model?.initial, []);
    seen.set(first, { key: first, trace: [] });
    frontier.push(seen.get(first)!);

    search: while (frontier.length > 0) {
      const node = frontier.shift()!;
      if (node.trace.length >= bound.depth) {
        complete = false;
        continue;
      }
      for (const step of config.steps) {
        const before = await reach(node.trace);
        const names = [...node.trace, step].map((entry) => entry.name);
        if (keyOf(before) !== node.key) {
          violate(
            'NONDETERMINISTIC',
            `replaying [${node.trace.map((entry) => entry.name).join(', ')}] gave a different state the second time. This is a fault of the fixture or the harness, not a finding about the component`,
            names.slice(0, -1),
          );
          complete = false;
          break search;
        }
        if (step.enabled && !step.enabled(body)) continue;
        const memos = config.invariants.map((invariant) => invariant.before?.(body));
        await run(step);
        transitions++;
        const after = config.model ? config.model.next(before as S, step.name) : undefined;
        inspect(step.name, memos, after, names);
        if (violations.length >= MAX_VIOLATIONS) {
          complete = false;
          break search;
        }
        const key = keyOf(after);
        edges.push(`  #${idOf(node.key)} -- ${step.name} --> #${idOf(key)}`);
        if (seen.has(key)) continue;
        if (seen.size >= bound.states) {
          complete = false;
          break search;
        }
        const next = { key, trace: [...node.trace, step] };
        seen.set(key, next);
        frontier.push(next);
        depth = Math.max(depth, next.trace.length);
      }
    }
  } finally {
    try {
      await stopFakeClock();
    } finally {
      settled();
    }
  }

  const failures = violations.map(
    (violation) => `${violation.rule}: ${violation.message}\n    steps: ${violation.trace.length ? violation.trace.join(' -> ') : '(first render)'}`,
  );
  const reach_ = complete
    ? `every state reachable with these steps, the deepest ${depth} steps from the first render. Bound: depth ${bound.depth} and ${bound.states} states, not reached, so the search is complete`
    : `BOUNDED: stopped at depth ${bound.depth} or ${bound.states} states, so states beyond that are not checked`;
  const summary =
    `K4 ${config.component}: ${seen.size} states and ${transitions} transitions over ${config.steps.length} steps ` +
    `(${config.steps.map((step) => step.name).join(', ')}). Covered: ${reach_}. ` +
    `Checked in each: ${config.invariants.map((invariant) => invariant.name).join('; ')}${config.model ? '; agreement with the reference model' : ''}. ` +
    `Scope: jsdom, no layout or positioning, animations end at once.`;
  const graph = [
    ...[...ids].map(([key, id]) => `#${id}\n${key.replace(/^/gm, '    ')}`),
    ...edges,
  ].join('\n');
  return { kind: 'K4', component: config.component, states: seen.size, transitions, depth, complete, forked: forkMounts.count > forksBefore, violations, failures, summary, graph };
}
