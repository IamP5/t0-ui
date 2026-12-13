// The differences from shadcn that are decisions of this repo and hold in every component. Each
// row rewrites a token of shadcn's before K6 compares it, so a component does not repeat the row in
// its meta.json. A row here hides a difference in every component: add one only when three or more
// components need it and the decision is already written in projects/registry/src/agent/guide.md,
// AGENTS.md or a meta.json. Everything else is a `classDifferences` row of the component.
//
// A row never excuses a token of t0's. It turns shadcn's token into the token t0 must write, so
// dropping that token from a part still fails the rule.
import { rtlTokens, turns } from './rtl';

export interface HouseRow {
  /** What shadcn writes, for a reader. */
  readonly shadcn: string;
  /** What t0 writes in its place, for a reader. */
  readonly t0: string;
  readonly reason: string;
  /**
   * The token t0 must write for `token`, or the tokens when it writes several, `null` when t0 writes
   * nothing for it, `undefined` when the row does not apply. `part` holds every token of shadcn's
   * part, `cn-*` names expanded.
   */
  readonly rewrite: (token: string, part: readonly string[]) => string | readonly string[] | null | undefined;
  /**
   * The row also rewrites what a row above it wrote, and a token t0 writes just as shadcn does. The
   * other rows stop at the first that applies, and leave alone a token t0 kept, as a native input
   * keeps `disabled:`.
   */
  readonly always?: true;
}

/** Splits `dark:data-[side=top]:h-4` into its variants and its utility, at each `:` outside brackets. */
export function variantsOf(token: string): string[] {
  const pieces: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < token.length; i++) {
    const char = token[i]!;
    if (char === '[' || char === '(') depth++;
    else if (char === ']' || char === ')') depth--;
    else if (char === ':' && depth === 0) {
      pieces.push(token.slice(from, i));
      from = i + 1;
    }
  }
  pieces.push(token.slice(from));
  return pieces;
}

const utility = (token: string) => variantsOf(token).at(-1)!.replace(/!$/, '');
const ANIMATE = /^animate-(in|out)$/;
const animates = (part: readonly string[]) => part.some((token) => ANIMATE.test(utility(token)));
const motion = (pattern: RegExp, t0: string) => (token: string) => (pattern.test(utility(token)) ? t0 : undefined);

const TW_ANIMATE = 'tw-animate-css is not installed. The motion foundation of projects/registry/src/styles/motion.css draws enter and exit, and guide.md says to use it.';

export const HOUSE: readonly HouseRow[] = [
  {
    shadcn: '`cn-menu-target`, `cn-menu-translucent`',
    t0: 'the same two names, which stay in the part as classes',
    reason:
      "Hooks of the menu color. shadcn's CLI rewrites them when it adds a part to a project: `cn-menu-target` is `dark` for an inverted menu, `cn-menu-translucent` is the classes of a translucent one, and both are nothing for the default. It finds them in the `className` of JSX, which an Angular part has none of, so a part keeps both as they are and no style writes them out. The theme stylesheet says what they draw: `themeToCss` of packages/theme/src/theme/compile.ts.",
    rewrite: (token) => (/^cn-(menu-target|menu-translucent)$/.test(token) ? token : undefined),
  },
  {
    shadcn: '`disabled:` and `aria-disabled:` variants',
    t0: '`data-disabled:`',
    reason: 'ui-sdk sets `data-disabled` on every disabled part, also on a link and on a control that stays focusable while disabled, which `disabled:` does not match.',
    rewrite: (token) => {
      const pieces = variantsOf(token);
      const variants = pieces.slice(0, -1);
      if (!variants.some((variant) => variant === 'disabled' || variant === 'aria-disabled')) return undefined;
      return [...variants.map((variant) => (variant === 'disabled' || variant === 'aria-disabled' ? 'data-disabled' : variant)), pieces.at(-1)!].join(':');
    },
  },
  {
    shadcn: '`data-horizontal`, `data-vertical` in a variant, such as `data-vertical:` and `group-data-horizontal/tabs:`',
    t0: '`data-[orientation=horizontal]`, `data-[orientation=vertical]`',
    reason: 'The Angular parts of ui-sdk set `data-orientation` and no `data-horizontal` or `data-vertical` attribute, so the variant of shadcn would never match.',
    rewrite: (token) => {
      const pieces = variantsOf(token);
      const variants = pieces.slice(0, -1).map((variant) => variant.replace(/(^|-)data-(horizontal|vertical)(?=$|\/)/, '$1data-[orientation=$2]'));
      const turned = [...variants, pieces.at(-1)!].join(':');
      return turned === token ? undefined : turned;
    },
  },
  {
    shadcn: '`cn-font-heading`',
    t0: '`font-heading`',
    reason: "The nova style has no rule for it. shadcn's builder writes `font-heading` in its place, and the theme sets `--font-heading`.",
    rewrite: (token) => (token === 'cn-font-heading' ? 'font-heading' : undefined),
  },
  { shadcn: '`animate-in`, `animate-out` under any variant', t0: '`motion-presence`', reason: TW_ANIMATE, rewrite: motion(ANIMATE, 'motion-presence') },
  { shadcn: '`fade-in-*`, `fade-out-*` under any variant', t0: '`motion-fade`', reason: TW_ANIMATE, rewrite: motion(/^fade-(in|out)-/, 'motion-fade') },
  { shadcn: '`zoom-in-*`, `zoom-out-*` under any variant', t0: '`motion-zoom`', reason: TW_ANIMATE, rewrite: motion(/^zoom-(in|out)-/, 'motion-zoom') },
  {
    shadcn: '`slide-in-from-*`, `slide-out-to-*` under any variant',
    t0: '`motion-slide`',
    reason: TW_ANIMATE,
    rewrite: motion(/^slide-(in-from|out-to)-/, 'motion-slide'),
  },
  {
    shadcn: '`duration-*` on a part that has `animate-in` or `animate-out`',
    t0: 'nothing',
    reason: `${TW_ANIMATE} \`motion-presence\` sets the duration.`,
    rewrite: (token, part) => (/^duration-/.test(utility(token)) && animates(part) ? null : undefined),
  },
  {
    shadcn: 'a class that names a physical side, such as `pl-2`, `right-3`, `rounded-r-md`, `border-l-0`, `text-left` and `ml-auto`; `translate-x-*`, `space-x-*`, `divide-x-*` and `cursor-w-resize`; `cn-rtl-flip`',
    t0: 'what `shadcn add` writes for it in a project with `rtl: true`: `ps-2`, `end-3`, `rounded-e-md`, `border-s-0`, `text-start`, `ms-auto`; the same token and an `rtl:` token beside it; `rtl:rotate-180`',
    reason:
      "shadcn's source is written left to right and its CLI rewrites it for a project that reads right to left. A registry part serves both, so it carries the rewritten classes, which draw the same left to right. rtl.ts is shadcn's transform, and `rtl-apply.ts <name>` writes it into a part.",
    always: true,
    rewrite: (token) => (turns(token) ? rtlTokens(token) : undefined),
  },
];
