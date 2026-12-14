// K3 and K4 for copy-button.
//
// K3 property: for every combination of variant, size, disabled, name and user class, at rest: the
// button is a real button with its name, its state attributes and every class of a Button of that
// variant and size, and the copy icon is on show and the check is not. An icon size draws no text.
// Harm: a copy button that assistive tech cannot name, one that copies while it is disabled, or a
// text that runs out of a square button.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: a button that never says it copied, says
// so for ever, or takes focus away from the keyboard.
// K4 scope: one button with text between two others, in jsdom, with the clipboard that user-event
// puts on the page. Not covered: a clipboard the browser refuses, which copy-button.spec.ts has, and
// the width as it is drawn, which verification/motion/copy-button.test.ts measures. The model keeps
// no clock. That is exact here because a step takes 50ms of fake time, the search is at most 8 steps
// deep, and only `wait 2000ms` reaches the 2 seconds the check stays.
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { click, explore, press, wait, type Model } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, withHost, withTemplate, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { CopyButton } from './copy-button';

// ---- K3 ----------------------------------------------------------------------------------

const axes = {
  variant: [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])],
  size: [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])],
  disabled: [false, true],
  label: [undefined, 'Copy the command'],
  userClass: [undefined, 'rounded-full'],
} as const;
type Inputs = Combination<typeof axes>;
const template = ({ variant, size, disabled, label, userClass }: Inputs) =>
  `<button t0CopyButton value="npm test" ${attrs({ variant, size, disabled, 'aria-label': label, class: userClass })}>Copy it</button>`;
const parts = ({ variant = 'outline', size = 'default', disabled, label, userClass }: Inputs): PartContract[] => {
  const icon = size.startsWith('icon');
  return [
    {
      part: 'CopyButton',
      selector: '[t0CopyButton]',
      role: 'button',
      name: label ?? (icon ? 'Copy' : 'Copy it'),
      slot: 'button',
      attributes: {
        'data-variant': variant,
        'data-size': size,
        'data-copied': null,
        'data-disabled': disabled ? '' : null,
        'aria-label': label ?? (icon ? 'Copy' : null),
        disabled: disabled ? '' : null,
        type: 'button',
      },
      classes: override(buttonVariants({ variant, size }), userClass).split(' '),
      absent: userClass ? ['rounded-lg'] : [],
    },
    { part: 'CopyButton, the swap', selector: '[t0CopyButton] > [t0ActionSwap]', attributes: { 'data-value': 'copy' } },
    {
      part: 'CopyButton, the copy icon',
      selector: '[data-value="copy"]:not([inert]) > svg.lucide-copy',
      attributes: { 'aria-hidden': 'true', 'data-icon': 'inline-start' },
    },
    {
      part: 'CopyButton, the check',
      selector: '[data-value="copied"][inert] > svg.lucide-check',
      attributes: { 'aria-hidden': 'true', 'data-icon': 'inline-start' },
    },
  ];
};
const check = (part: unknown) => checkVariants({ component: 'copy-button', axes, imports: [part], template, parts });

describe('CopyButton rules: K3', { timeout: scaled(120_000) }, () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await check(CopyButton));
  });

  it('catches a broken disabled input: one that does not forward it to the ui-sdk Button', async ({ task }) => {
    catches(task, await check(forkPart(CopyButton, withoutInput(ButtonPrimitive, 'disabled'))), /disabled=true, .*data-disabled is null, expected ""/);
  });

  it('catches a broken name: an icon with nothing that names the button', async ({ task }) => {
    catches(task, await check(forkPart(CopyButton, withHost('[attr.aria-label]', undefined))), /size=icon, .*aria-label is null, expected "Copy"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <button t0CopyButton value="const a = 1">Copy it</button>
  <button>After</button>`;
const copyButton = (body: HTMLElement) => body.querySelector('[t0CopyButton]');

type Focus = 'page' | 'Before' | 'copy' | 'After';
interface State {
  readonly copied: boolean;
  /** The label that is read. */
  readonly label: 'Copy it' | 'Copied';
  readonly focus: Focus;
}
const ORDER: readonly Focus[] = ['Before', 'copy', 'After'];
const tab = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? ORDER[0]! : ORDER.at(-1)!;
  return ORDER[ORDER.indexOf(focus) + by] ?? 'page';
};
const copied = (focus: Focus): State => ({ copied: true, label: 'Copied', focus });

const model: Model<State> = {
  initial: { copied: false, label: 'Copy it', focus: 'page' },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state.focus, -1) };
    if (step === 'press Enter' || step === 'press Space') return state.focus === 'copy' ? copied('copy') : state;
    if (step === 'click the copy button') return copied('copy');
    return { ...state, copied: false, label: 'Copy it' };
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const button = copyButton(body)!;
    return {
      copied: button.hasAttribute('data-copied'),
      label: button.querySelector('[t0ActionSwapItem]:not([inert])')?.textContent?.trim() as State['label'],
      focus: !active || active === body ? 'page' : active === button ? 'copy' : (active.textContent?.trim() as Focus),
    };
  },
};
const search = (part: unknown) =>
  explore<State>({
    component: 'copy-button',
    mount: () => mount(fixture, [part]),
    steps: [press('Tab'), press('Shift+Tab'), press('Enter'), press('Space'), click('the copy button', copyButton), wait(2000)],
    model,
    invariants: COMMON,
  });

describe('CopyButton rules: K4', { timeout: scaled(120_000) }, () => {
  it('K4: every state a press and two seconds can reach agrees with the model', async ({ task }) => {
    const result = await search(CopyButton);
    holds(task, result);
    expect(result.complete).toBe(true);
  });

  it('catches a broken copied state: one that does not write data-copied', async ({ task }) => {
    catches(task, await search(forkPart(CopyButton, withHost('[attr.data-copied]', undefined))), /reference model: the model expects \{"copied":true/);
  });

  it('catches a broken label: one that still says Copy after it copied', async ({ task }) => {
    const Broken = forkPart(CopyButton, withTemplate((text) => text.replace("copied() ? 'copied' : 'copy'", "'copy'")));
    catches(task, await search(Broken), /reference model: the model expects \{"copied":true,"label":"Copied"/);
  });
});
