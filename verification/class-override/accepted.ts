// Conflicts that scripts/class-override.ts passes over. A row is for a `partial` or a `crossed`
// conflict only, against a token that t0 writes and shadcn does not, where the part's token needs
// a state that cannot occur at that element. For any other conflict, and for a state that can
// occur, write the part's variant out in the consumer's class. The check fails on a row that
// accepts nothing, so the list can only shrink.
import type { Accepted } from './find';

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
  // CommandInput gives its InputGroup the height of its rule, `cn-command-input-group`. nova, vega,
  // mira, sera and rhea write it with `!`, which wins in both renders. These three write it without.
  ...['maia', 'lyra', 'luma'].map((style) => ({
    file: `projects/registry/styles/ui-sdk-${style}/ui/command/command.ts`,
    part: 'InputGroup',
    token: 'has-[>textarea]:h-auto',
    reason: 'The group of CommandInput holds an input and no textarea.',
  })),
];

// The two rows this list held were for a token of a `cn-*` rule of shadcn's, on the Item of
// codespaces-card.ts. shadcn's built class list has that token too, so its own render loses there.
export const ACCEPTED: readonly Accepted[] = [];
