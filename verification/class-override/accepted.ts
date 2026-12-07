// Conflicts that scripts/class-override.ts passes over. A row is for a `partial` or a `crossed`
// conflict only, where the part's token needs a state that cannot occur at that element. For any
// other conflict, and for a state that can occur, write the part's variant out in the consumer's
// class, as usage-card.ts does with `[a]:hover:bg-transparent`. The check fails on a row that
// accepts nothing, so the list can only shrink.
import type { Accepted } from './find';

const NOT_IN_A_MENU = 'The card is not inside a menu, so the item never has the padding a menu takes away. shadcn writes `px-1 pt-2` here.';

export const ACCEPTED: readonly Accepted[] = [
  { file: 'projects/registry/src/blocks/preview/cards/codespaces-card.ts', part: 'Item', token: 'in-data-[slot=dropdown-menu-content]:p-0', reason: NOT_IN_A_MENU },
  { file: 'projects/registry/src/blocks/preview/cards/codespaces-card.ts', part: 'Item', token: 'in-data-[slot=menu-content]:p-0', reason: NOT_IN_A_MENU },
];
