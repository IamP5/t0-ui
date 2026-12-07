// K3 and K4 for code-block.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a destructive block that draws as a default one,
// numbered code with no numbers, or a copy button that assistive tech and agents cannot name.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a copy button that never says it
// copied, says so for ever, or takes focus away from the keyboard.
// K4 scope: one block with a copy button in its header and code given as text, between two plain
// buttons, in jsdom, with the clipboard that user-event puts on the page. Not covered: a clipboard
// the browser refuses (code-block.spec.ts has it), scrolling the code with the keyboard, selecting
// and copying text by hand, the actions that show only on hover when they sit right in the block.
// The model keeps no clock. That is exact here because a step takes 50ms of fake time, the search
// is at most 8 steps deep, and only `wait 2000ms` reaches the 2 seconds the copied state lasts.
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { cn } from '@/lib/utils';
import { ariaSnapshot, click, explore, press, wait, type Model } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withTemplate, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
  codeBlockLineVariants,
  codeBlockVariants,
  type CodeBlockLineVariant,
  type CodeBlockSize,
  type CodeBlockVariant,
} from './code-block';

const imports = [
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
];

// ---- K3 ----------------------------------------------------------------------------------

// `allOf` stops compiling when a variant gains or loses a value, so each product stays full.
const blockAxes = {
  variant: [undefined, ...allOf<CodeBlockVariant>()(['default', 'destructive'])],
  size: [undefined, ...allOf<CodeBlockSize>()(['default', 'sm'])],
  userClass: [undefined, 'rounded-none'],
} as const;
const blockTemplate = ({ variant, size, userClass }: Combination<typeof blockAxes>) =>
  `<div t0CodeBlock ${attrs({ variant, size, class: userClass })}></div>`;
const blockParts = ({ variant = 'default', size = 'default', userClass }: Combination<typeof blockAxes>): PartContract[] => [
  {
    part: 'CodeBlock',
    selector: '[data-slot="code-block"]',
    slot: 'code-block',
    attributes: { 'data-variant': variant, 'data-size': size },
    classes: cn(codeBlockVariants({ variant }), userClass).split(' '),
    absent: [...(userClass ? ['rounded-lg'] : []), variant === 'default' ? 'text-destructive' : 'text-foreground'],
  },
];

const sectionAxes = { userClass: [undefined, 'gap-4'] } as const;
const sectionTemplate = ({ userClass }: Combination<typeof sectionAxes>) => `
  <div t0CodeBlock>
    <div t0CodeBlockHeader ${attrs({ class: userClass })}>
      <div t0CodeBlockTitle ${attrs({ class: userClass })}>route.ts</div>
      <div t0CodeBlockActions ${attrs({ class: userClass })}></div>
    </div>
    <div t0CodeBlockFooter ${attrs({ class: userClass })}>1 line</div>
  </div>`;
const sectionParts = ({ userClass }: Combination<typeof sectionAxes>): PartContract[] => {
  const section = (part: string, slot: string, classes: string[], gap?: string): PartContract => ({
    part,
    selector: `[data-slot="${slot}"]`,
    slot,
    classes: [...classes, ...(userClass ? [userClass] : gap ? [gap] : [])],
    absent: userClass && gap ? [gap] : [],
  });
  return [
    section('CodeBlockHeader', 'code-block-header', ['flex', 'px-3', 'pt-3', 'text-muted-foreground'], 'gap-2'),
    section('CodeBlockTitle', 'code-block-title', ['truncate', 'font-medium', 'text-foreground']),
    section('CodeBlockActions', 'code-block-actions', ['ms-auto', 'flex', '[[data-slot=code-block]>&]:absolute'], 'gap-1'),
    section('CodeBlockFooter', 'code-block-footer', ['flex', 'px-3', 'pb-3', 'text-muted-foreground'], 'gap-2'),
  ];
};

const contentAxes = {
  wrap: [undefined, false, true],
  lineNumbers: [undefined, false, true],
  startLine: [undefined, 1, 12],
  // Three lines, the second one empty, and a last newline that makes no line.
  code: [undefined, 'first\n\nthird\n'],
  userClass: [undefined, 'px-9'],
} as const;
const contentTemplate = ({ wrap, lineNumbers, startLine, code, userClass }: Combination<typeof contentAxes>) =>
  `<pre t0CodeBlockContent ${attrs({ wrap, lineNumbers, startLine, class: userClass })} ${code === undefined ? '' : `[code]='${JSON.stringify(code)}'`}>${code === undefined ? 'plain' : ''}</pre>`;
const contentParts = ({ wrap, lineNumbers, startLine = 1, code, userClass }: Combination<typeof contentAxes>): PartContract[] => [
  {
    part: 'CodeBlockContent',
    selector: 'pre[data-slot="code-block-content"]',
    role: 'group',
    slot: 'code-block-content',
    attributes: {
      'data-wrap': wrap ? '' : null,
      'data-numbered': lineNumbers ? '' : null,
      dir: 'ltr',
      tabindex: '0',
      style: `counter-reset: line ${startLine - 1};`,
    },
    classes: ['overflow-auto', 'font-mono', 'outline-none', 'py-3', 'data-wrap:whitespace-pre-wrap', userClass ?? 'px-3'],
    absent: userClass ? ['px-3'] : [],
  },
  {
    part: 'CodeBlockContent code',
    selector: 'pre[data-slot="code-block-content"] > code[data-slot="code-block-code"]',
    slot: 'code-block-code',
    classes: ['grid', 'min-w-max', 'in-data-numbered:grid-cols-[auto_1fr]', 'in-data-wrap:min-w-0'],
  },
  {
    part: 'CodeBlockContent lines',
    selector: 'code[data-slot="code-block-code"] > [data-slot="code-block-line"]',
    count: lineNumbers && code !== undefined ? 3 : 0,
  },
];

const lineAxes = {
  variant: [undefined, ...allOf<CodeBlockLineVariant>()(['default', 'added', 'removed', 'highlighted'])],
  userClass: [undefined, 'px-9'],
} as const;
const lineTemplate = ({ variant, userClass }: Combination<typeof lineAxes>) =>
  `<pre t0CodeBlockContent lineNumbers><span t0CodeBlockLine ${attrs({ variant, class: userClass })}>const a = 1</span></pre>`;
const lineParts = ({ variant = 'default', userClass }: Combination<typeof lineAxes>): PartContract[] => [
  {
    part: 'CodeBlockLine',
    selector: 'span[data-slot="code-block-line"]',
    slot: 'code-block-line',
    attributes: { 'data-variant': variant },
    classes: cn(codeBlockLineVariants({ variant }), userClass).split(' '),
    absent: [
      ...(userClass ? ['px-3'] : []),
      ...(variant === 'default' ? ['bg-muted', 'bg-destructive/10'] : []),
      ...(variant === 'removed' ? ['bg-muted'] : ['bg-destructive/10']),
    ],
  },
  {
    part: 'CodeBlockLine content',
    selector: 'span[data-slot="code-block-line"] > span[data-slot="code-block-line-content"]',
    slot: 'code-block-line-content',
    classes: ['min-w-0'],
  },
];

const copyAxes = {
  variant: [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])],
  size: [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])],
  disabled: [false, true],
  label: [undefined, 'Copy the command'],
  userClass: [undefined, 'rounded-full'],
} as const;
const copyTemplate = ({ variant, size, disabled, label, userClass }: Combination<typeof copyAxes>) =>
  `<button t0CodeBlockCopyButton value="npm test" ${attrs({ variant, size, disabled, 'aria-label': label, class: userClass })}></button>`;
const copyParts = ({ variant = 'ghost', size = 'icon-xs', disabled, label, userClass }: Combination<typeof copyAxes>): PartContract[] => [
  {
    part: 'CodeBlockCopyButton',
    selector: 'button[data-slot="button"]',
    role: 'button',
    name: label ?? 'Copy',
    slot: 'button',
    attributes: {
      'data-variant': variant,
      'data-size': size,
      'data-copied': null,
      'data-disabled': disabled ? '' : null,
      disabled: disabled ? '' : null,
      type: 'button',
    },
    classes: cn(buttonVariants({ variant, size }), userClass).split(' '),
    absent: userClass ? ['rounded-lg'] : [],
  },
  {
    part: 'CodeBlockCopyButton icon',
    selector: 'button[data-slot="button"] > svg',
    attributes: { 'aria-hidden': 'true' },
    classes: ['lucide-copy'],
  },
];

describe('CodeBlock rules: K3', { timeout: 120_000 }, () => {
  it('K3: the block holds its contract for every combination of variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'code-block', axes: blockAxes, imports, template: blockTemplate, parts: blockParts }));
  });

  it('K3: the header, title, actions and footer hold their contract with and without a user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'code-block', axes: sectionAxes, imports, template: sectionTemplate, parts: sectionParts }));
  });

  it('K3: the content holds its contract for every combination of wrap, line numbers, start line and code', async ({ task }) => {
    holds(task, await checkVariants({ component: 'code-block', axes: contentAxes, imports, template: contentTemplate, parts: contentParts }));
  });

  it('K3: a line holds its contract for every variant', async ({ task }) => {
    holds(task, await checkVariants({ component: 'code-block', axes: lineAxes, imports, template: lineTemplate, parts: lineParts }));
  });

  it('K3: the copy button holds its contract for every combination of variant, size, disabled and name', async ({ task }) => {
    holds(task, await checkVariants({ component: 'code-block', axes: copyAxes, imports, template: copyTemplate, parts: copyParts }));
  });

  it('catches a broken size: a CodeBlock that does not write data-size, which the parts inside style from', async ({ task }) => {
    const Broken = forkPart(CodeBlock, withHost('[attr.data-size]', undefined));
    const result = await checkVariants({ component: 'code-block', axes: blockAxes, imports: swap(imports, CodeBlock, Broken), template: blockTemplate, parts: blockParts });
    catches(task, result, /size=sm, .*data-size is null, expected "sm"/);
  });

  it('catches a broken line number switch: a CodeBlockContent that does not write data-numbered', async ({ task }) => {
    const Broken = forkPart(CodeBlockContent, withHost('[attr.data-numbered]', undefined));
    const result = await checkVariants({ component: 'code-block', axes: contentAxes, imports: swap(imports, CodeBlockContent, Broken), template: contentTemplate, parts: contentParts });
    catches(task, result, /lineNumbers=true, .*data-numbered is null, expected ""/);
  });

  it('catches a broken disabled input: a copy button that does not forward `disabled` to the ui-sdk Button', async ({ task }) => {
    const Broken = forkPart(CodeBlockCopyButton, withoutInput(ButtonPrimitive, 'disabled'));
    const result = await checkVariants({ component: 'code-block', axes: copyAxes, imports: swap(imports, CodeBlockCopyButton, Broken), template: copyTemplate, parts: copyParts });
    catches(task, result, /disabled=true, .*data-disabled is null, expected ""/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0CodeBlock>
    <div t0CodeBlockHeader>
      <div t0CodeBlockTitle>route.ts</div>
      <div t0CodeBlockActions>
        <button t0CodeBlockCopyButton value="const a = 1"></button>
      </div>
    </div>
    <pre t0CodeBlockContent code="const a = 1"></pre>
  </div>
  <button>After</button>`;

const copyButton = (body: HTMLElement) => body.querySelector('[data-slot="code-block-actions"] > button');

const steps = [
  press('Tab'),
  press('Shift+Tab'),
  press('Enter'),
  press('Space'),
  click('the copy button', copyButton),
  wait(2000),
];

// The reference model, from shadcn's CodeBlockCopyButton and ui-sdk's Button docs: a press copies
// and the button says so, two seconds later it says Copy again, and nothing moves focus but Tab
// and the click. The code is a Tab stop after the copy button, so the keyboard can scroll it.
type Focus = 'page' | 'Before' | 'copy' | 'code' | 'After';
interface State {
  readonly copied: boolean;
  readonly focus: Focus;
}
const ORDER: readonly Focus[] = ['Before', 'copy', 'code', 'After'];
/** Tab past either end leaves the page, and from outside it enters at that end. */
const tab = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? ORDER[0]! : ORDER.at(-1)!;
  return ORDER[ORDER.indexOf(focus) + by] ?? 'page';
};

const model: Model<State> = {
  initial: { copied: false, focus: 'page' },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state.focus, -1) };
    if (step === 'press Enter' || step === 'press Space') return state.focus === 'copy' ? { ...state, copied: true } : state;
    if (step === 'click the copy button') return { copied: true, focus: 'copy' };
    if (step === 'wait 2000ms') return { ...state, copied: false };
    return state;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const focus = (): Focus => {
      if (!active || active === body) return 'page';
      if (active === copyButton(body)) return 'copy';
      if (active.matches('[data-slot="code-block-content"]')) return 'code';
      return active.textContent?.trim() as Focus;
    };
    return { copied: copyButton(body)!.hasAttribute('data-copied'), focus: focus() };
  },
};

const theCopyButtonShowsWhatItSays: Invariant = {
  name: 'the name and the icon of the copy button match data-copied',
  check: ({ body }) => {
    const button = copyButton(body)!;
    const copied = button.hasAttribute('data-copied');
    const name = button.getAttribute('aria-label');
    const icons = [...button.querySelectorAll('svg')].map((icon) => (icon.classList.contains('lucide-check') ? 'check' : 'copy'));
    return name === (copied ? 'Copied' : 'Copy') && icons.join() === (copied ? 'check' : 'copy')
      ? undefined
      : `the copy button ${copied ? 'has' : 'lacks'} data-copied, is named "${name}" and draws the icons [${icons.join(', ')}]`;
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'code-block',
  mount: () => mount(fixture, parts),
  steps,
  model,
  // ui-sdk's live region stays on the page body with the last thing it said, after the block that
  // said it is gone. It is not a state of the block, so two states do not differ by it.
  observe: (body: HTMLElement) =>
    ariaSnapshot(body)
      .split('\n')
      .filter((line) => !line.startsWith('status'))
      .join('\n'),
  invariants: [...COMMON, theCopyButtonShowsWhatItSays],
});

describe('CodeBlock rules: K4', { timeout: 120_000 }, () => {
  // ui-sdk's live region stays on the page body after the last test. The specs share one page, and
  // a spec that looks for the one element with role="status" would find it.
  afterAll(() => {
    document.querySelectorAll('[data-ui-sdk-announcer]').forEach((region) => region.remove());
  });

  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken copied state: a copy button that does not write data-copied', async ({ task }) => {
    const Broken = forkPart(CodeBlockCopyButton, withHost('[attr.data-copied]', undefined));
    const result = await explore(exploration(swap(imports, CodeBlockCopyButton, Broken)));
    catches(task, result, /reference model: the model expects \{"copied":true,"focus":"copy"\}/);
  });

  it('catches a broken icon: a copy button that keeps the copy icon after it copied', async ({ task }) => {
    const Broken = forkPart(
      CodeBlockCopyButton,
      withTemplate((template) => template.replace('@if (copied())', '@if (false)')),
    );
    const result = await explore(exploration(swap(imports, CodeBlockCopyButton, Broken)));
    catches(task, result, /the name and the icon of the copy button match data-copied: the copy button has data-copied, is named "Copied" and draws the icons \[copy\]/);
  });
});
