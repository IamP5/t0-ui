import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'button-group/button-group.ts';

// The group draws no surface and sets no text color, so its buttons and nested groups sit on
// whatever the group sits on. The text part draws `bg-muted` under the text it inherits.
export const roots: readonly Root[] = [
  { ...part(FILE, 'ButtonGroup', { children: [part(FILE, 'ButtonGroupText'), BUTTON] }), on: ANYWHERE },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'ButtonGroupSeparator', member: 'classes', why: 'a 1px line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'ButtonGroupText draws its inherited text in a faded muted color on the muted fill',
    file: FILE,
    find: 'rounded-lg border bg-muted px-2.5 text-sm font-medium',
    replace: 'rounded-lg border bg-muted px-2.5 text-sm font-medium text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'ButtonGroupText names a surface that is not a theme token',
    file: FILE,
    find: 'rounded-lg border bg-muted px-2.5 text-sm font-medium',
    replace: 'rounded-lg border bg-brand px-2.5 text-sm font-medium',
    expect: 'OUT OF STEP',
  },
  {
    name: 'ButtonGroupSeparator names a line color that is not a theme token',
    file: FILE,
    find: "'relative self-stretch bg-input ",
    replace: "'relative self-stretch bg-brand ",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'fb870892a261', commit: 'a9e8095' };
