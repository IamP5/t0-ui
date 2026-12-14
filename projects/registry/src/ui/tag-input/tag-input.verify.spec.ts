// K3 and K4 for tag-input.
//
// K3 property: for every combination of a value with or without tags, disabled, read-only and a user
// class, and of the status of a tag, each part renders with its role, name, data-slot, the state
// attributes of that combination and every class of the nova style. Harm: a disabled field that
// reads as editable, or a tag that needs the user and looks as any other.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: Enter that makes no tag, a comma left in
// the text, a repeated tag added twice, Backspace that removes the wrong thing, or focus lost when a
// tag goes.
// K4 scope: an uncontrolled field between two buttons, with the caret at the end, at most one letter
// of loose text and the tags x and a, in jsdom. Not covered: a paste, an input method, the caret
// between tags, undo, a bound value and a form (tag-input.spec.ts and
// verification/motion/tag-input.test.ts test most of them).
import {
  TokenInput as TokenInputPrimitive,
  TokenInputEditor as TokenInputEditorPrimitive,
  TokenInputToken as TokenInputTokenPrimitive,
  type Token,
} from '@ui-sdk/angular/token-input';
import { override } from '@/lib/utils';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { TokenInput, TokenInputEditor, TokenInputToken, TokenInputTokenDef, TokenInputTokenRemove } from './tag-input';

const ROOT = 'dark:bg-input/30 border-input focus-within:border-ring focus-within:ring-ring/50 has-aria-invalid:ring-destructive/20 dark:has-aria-invalid:ring-destructive/40 has-aria-invalid:border-destructive dark:has-aria-invalid:border-destructive/50 flex min-h-8 items-center rounded-lg border bg-transparent bg-clip-padding px-2.5 text-sm transition-colors focus-within:ring-3 has-aria-invalid:ring-3 py-0.5 has-data-[slot=token-input-token]:ps-1 relative isolate w-full cursor-text duration-motion-effects ease-motion-effects has-[[data-slot=token-input-editor][data-disabled]]:cursor-not-allowed has-[[data-slot=token-input-editor][data-disabled]]:opacity-50';
const EDITOR = 'leading-6.25 min-w-0 flex-1 wrap-anywhere whitespace-pre-wrap outline-none data-empty:before:pointer-events-none data-empty:before:float-start data-empty:before:h-0 data-empty:before:text-muted-foreground data-empty:before:content-[attr(aria-placeholder)] data-empty:before:transition-opacity data-empty:before:duration-motion-effects data-empty:before:ease-motion-effects in-data-leaving:data-empty:before:opacity-0';
const TOKEN =
  'bg-muted text-foreground h-[calc(--spacing(5.25))] w-fit items-center justify-center gap-1 rounded-sm px-1.5 text-xs font-medium whitespace-nowrap me-1 not-data-readonly:has-data-[slot=token-input-token-remove]:pe-0 motion-presence motion-fade motion-zoom inline-flex max-w-[calc(100%-0.5rem)] cursor-default align-baseline select-none data-pending:motion-pulse data-repeated:motion-pop data-selected:ring-2 data-selected:ring-ring data-unresolved:ring-1 data-unresolved:ring-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0';

const imports = [TokenInput, TokenInputEditor, TokenInputToken, TokenInputTokenDef, TokenInputTokenRemove];
const flag = (on: boolean | undefined) => (on ? '' : null);
const token = (status?: Token['status']): Token => ({ type: 'tag', value: 'one', label: 'One', ...(status && { status }) });

const axes = {
  tags: [false, true],
  disabled: [false, true],
  readOnly: [false, true],
  status: [undefined, 'pending', 'unresolved'],
  userClass: [undefined, 'h-20 rounded-none'],
} as const;
type Inputs = Combination<typeof axes>;
const template = ({ tags, disabled, readOnly, status, userClass }: Inputs) =>
  `<div t0TokenInput ${attrs({ disabled, readOnly, class: userClass })} [defaultValue]='${JSON.stringify(tags ? [token(status)] : [])}'>
    <div t0TokenInputEditor aria-label="Topics" placeholder="Add one"></div>
    <span *t0TokenInputTokenDef="let token" t0TokenInputToken>{{ token.label }}<span t0TokenInputTokenRemove></span></span>
  </div>`;
const parts = ({ tags, disabled, readOnly, status, userClass }: Inputs): PartContract[] => [
  {
    part: 'TokenInput',
    selector: '[t0TokenInput]',
    classes: override(ROOT, userClass).split(' '),
    absent: userClass ? ['rounded-lg'] : [],
  },
  {
    part: 'TokenInputEditor',
    selector: '[data-slot="token-input-editor"]',
    role: 'textbox',
    name: 'Topics',
    slot: 'token-input-editor',
    attributes: {
      'aria-placeholder': 'Add one',
      'data-empty': flag(!tags),
      'data-disabled': flag(disabled),
      'data-readonly': flag(readOnly),
    },
    classes: EDITOR.split(' '),
  },
  {
    part: 'TokenInputToken',
    selector: '[data-slot="token-input-token"]',
    count: tags ? 1 : 0,
    attributes: {
      'data-token-type': 'tag',
      'data-pending': flag(status === 'pending'),
      'data-unresolved': flag(status === 'unresolved'),
      'data-disabled': flag(disabled),
      'data-readonly': flag(readOnly),
      'data-repeated': null,
    },
    classes: TOKEN.split(' '),
  },
  {
    part: 'TokenInputTokenRemove',
    selector: '[data-slot="token-input-token-remove"]',
    count: tags ? 1 : 0,
    attributes: { 'aria-hidden': 'true', 'data-disabled': flag(disabled), 'data-readonly': flag(readOnly) },
    classes: ['size-6', '-ms-1', 'opacity-50', 'data-readonly:hidden'],
  },
];
const rule = { component: 'tag-input', axes, template, parts };

describe('TokenInput rules: K3', { timeout: scaled(30_000) }, () => {
  it('K3: every part holds its contract for every combination of value, state and class', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('catches a broken disabled input: a TokenInput that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(TokenInput, withoutInput(TokenInputPrimitive, 'disabled'));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, TokenInput, Broken) }), /disabled=true, .*data-disabled is null, expected ""/);
  });

  it('catches a broken placeholder input: a TokenInputEditor that does not forward `placeholder`', async ({ task }) => {
    const Broken = forkPart(TokenInputEditor, withoutInput(TokenInputEditorPrimitive, 'placeholder'));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, TokenInputEditor, Broken) }), /aria-placeholder is null, expected "Add one"/);
  });

  it('catches a broken class binding: a TokenInputToken that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(TokenInputToken, withHost('[class]', undefined));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, TokenInputToken, Broken) }), /TokenInputToken \[.*lacks the class motion-presence/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0TokenInput [createToken]="tag" [defaultValue]="value">
    <div t0TokenInputEditor aria-label="Topics"></div>
    <span *t0TokenInputTokenDef="let token" t0TokenInputToken>{{ token.label }}<span t0TokenInputTokenRemove></span></span>
  </div>
  <button>After</button>`;
const tag = (text: string): Token => ({ type: 'tag', value: text, label: text });

const editor = (body: HTMLElement) => body.querySelector('[data-slot="token-input-editor"]')!;
const tagsOf = (body: HTMLElement) => [...body.querySelectorAll('[data-slot="token-input-editor"] [data-slot="token-input-token"]')].map((one) => one.textContent!);
// The text of the editor outside its tags, without the zero-width characters that hold the caret.
const looseText = (body: HTMLElement) => {
  const copy = editor(body).cloneNode(true) as HTMLElement;
  for (const host of copy.querySelectorAll('[data-token-id]')) host.remove();
  return copy.textContent!.replace(/[​﻿]/g, '');
};
const focused = (body: HTMLElement) => body.ownerDocument.activeElement === editor(body);

interface State {
  readonly focus: 'page' | 'Before' | 'Topics' | 'After';
  readonly tags: readonly string[];
  readonly text: string;
}
const ORDER: readonly State['focus'][] = ['page', 'Before', 'Topics', 'After'];
const commit = (state: State): State => ({ ...state, text: '', tags: state.text && !state.tags.includes(state.text) ? [...state.tags, state.text] : state.tags });

// Tab and a click put the caret where the browser works out, which jsdom does not. So they end with
// the caret after the last tag, where the model has it.
const thenCaretAtEnd = (step: Step): Step => ({
  ...step,
  run: async (user, body) => {
    await step.run(user, body);
    if (!focused(body)) return;
    const selection = body.ownerDocument.getSelection()!;
    selection.selectAllChildren(editor(body));
    selection.collapseToEnd();
  },
});

// One letter at a time keeps the search finite: a letter is typed only into a field with no loose text.
const typing = (key: string, ready: (body: HTMLElement) => boolean) => ({ ...press(key), enabled: (body: HTMLElement) => focused(body) && ready(body) });
const empty = (body: HTMLElement) => looseText(body) === '';
const steps = [
  typing('a', empty),
  typing('x', empty),
  typing(',', (body) => !empty(body)),
  press('Enter'),
  press('Backspace'),
  thenCaretAtEnd(press('Tab')),
  thenCaretAtEnd(press('Shift+Tab')),
  thenCaretAtEnd(click('remove of the first tag', (body) => body.querySelector('[data-slot="token-input-token-remove"]'))),
];

// The reference model: Enter, a comma and leaving the field make a tag of the text, unless the field
// holds it. Backspace removes the letter, or the last tag when there is none. A remove button
// removes its tag and puts focus in the field.
const model: Model<State> = {
  initial: { focus: 'Topics', tags: ['x'], text: '' },
  next(state, step) {
    if (step === 'press Tab' || step === 'press Shift+Tab') {
      const to = ORDER[(ORDER.indexOf(state.focus) + (step === 'press Tab' ? 1 : 3)) % 4]!;
      return { ...(state.focus === 'Topics' ? commit(state) : state), focus: to };
    }
    if (step.startsWith('click')) return { ...state, tags: state.tags.slice(1), focus: 'Topics' };
    if (state.focus !== 'Topics') return state;
    if (step === 'press Backspace') return state.text ? { ...state, text: '' } : { ...state, tags: state.tags.slice(0, -1) };
    if (step === 'press Enter' || step === 'press ,') return commit(state);
    return { ...state, text: step.slice(-1) };
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const focus = active === body || !active ? 'page' : focused(body) ? 'Topics' : (active.textContent as State['focus']);
    return { focus, tags: tagsOf(body), text: looseText(body) };
  },
};

const placeholderMatchesEmpty: Invariant = {
  name: 'the editor is marked empty exactly while it holds no tag and no text',
  check: ({ body }) => {
    const marked = editor(body).hasAttribute('data-empty');
    const bare = tagsOf(body).length === 0 && looseText(body) === '';
    return marked === bare ? undefined : `data-empty is ${marked} with ${tagsOf(body).length} tags and the text "${looseText(body)}"`;
  },
};

const exploration = (withImports: readonly unknown[]) => ({
  component: 'tag-input',
  mount: () => mount(fixture, withImports, { tag, value: [tag('x')] }),
  start: [press('Tab'), thenCaretAtEnd(press('Tab'))],
  steps,
  model,
  invariants: [...COMMON, placeholderMatchesEmpty],
});

describe('TokenInput rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken leave: a TokenInput that does not listen to focus leaving', async ({ task }) => {
    const Broken = forkPart(TokenInput, withHost('(focusout)', undefined));
    catches(task, await explore(exploration(swap(imports, TokenInput, Broken))), /reference model/);
  });

  it('catches a broken start: a TokenInput that does not forward `defaultValue`', async ({ task }) => {
    const Broken = forkPart(TokenInput, withoutInput(TokenInputPrimitive, 'defaultValue'));
    catches(task, await explore(exploration(swap(imports, TokenInput, Broken))), /reference model/);
  });
});
