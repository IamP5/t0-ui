// Conflicts that scripts/class-override.ts passes over. A row is for a `partial` or a `crossed`
// conflict only, where the part's token needs a state that cannot occur at that element. For any
// other conflict, and for a state that can occur, write the part's variant out in the consumer's
// class, as usage-card.ts does with `[a]:hover:bg-transparent`. The check fails on a row that
// accepts nothing, so the list can only shrink.
import type { Accepted } from './find';

const NOT_IN_A_MENU = 'The card is not inside a menu, so the item never has the padding a menu takes away. shadcn writes `px-1 pt-2` here.';

/**
 * Where a part's `override` drops a token that shadcn writes in its `.tsx` and React's merge keeps,
 * so t0 and shadcn's render differ in the state the token names. A row says why that state does
 * not occur at the element. Where it can occur, write the part's token in the consumer's class.
 */
export const OVER_REACT: readonly Accepted[] = [
  {
    file: 'projects/registry/src/blocks/preview/cards/codespaces-card.ts',
    part: 'FieldLabel',
    token: 'has-[>[data-slot=field]]:w-full',
    reason: 'The label holds text and no field.',
  },
  {
    file: 'projects/docs/src/app/examples/drawer-lab.ts',
    part: 'DrawerContent',
    token: 'data-[swipe-axis=x]:h-full',
    reason: 'The drawer opens from the bottom, so its swipe axis is y.',
  },
  ...['data-[status=error]:text-destructive', 'data-[status=error]:in-[a:hover,button:hover]:text-destructive'].map((token) => ({
    file: 'projects/docs/src/app/examples/trace-lab.ts',
    part: 'TraceLine',
    token,
    reason: 'The line has no status.',
  })),
];

export const ACCEPTED: readonly Accepted[] = [
  { file: 'projects/registry/src/blocks/preview/cards/codespaces-card.ts', part: 'Item', token: 'in-data-[slot=dropdown-menu-content]:p-0', reason: NOT_IN_A_MENU },
  { file: 'projects/registry/src/blocks/preview/cards/codespaces-card.ts', part: 'Item', token: 'in-data-[slot=menu-content]:p-0', reason: NOT_IN_A_MENU },
];
