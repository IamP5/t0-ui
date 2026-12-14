import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'button-group/button-group.ts';

// The group draws no surface and sets no text color, so its buttons and nested groups sit on
// whatever the group sits on. The text part draws `bg-muted` under the text it inherits. So does the
// indicator: it is drawn behind a ghost button alone, which inherits its text. The other colors of a
// ghost button are on the same background in the button itself, as `hover:` and `aria-expanded:`.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'ButtonGroup', { children: [part(FILE, 'ButtonGroupText'), part(FILE, 'ButtonGroupIndicator'), BUTTON] }),
    on: ANYWHERE,
  },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'ButtonGroupSeparator', member: 'classes', why: 'a 1px line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'ButtonGroupText draws its inherited text in a faded muted color on the muted fill',
    file: FILE,
    find: 'font-medium',
    replace: 'font-medium text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'ButtonGroupText names a surface that is not a theme token',
    file: FILE,
    find: 'bg-muted gap-2',
    replace: 'bg-brand gap-2',
    expect: 'OUT OF STEP',
  },
  {
    name: 'ButtonGroupSeparator names a line color that is not a theme token',
    file: FILE,
    find: 'bg-input',
    replace: 'bg-brand',
    expect: 'OUT OF STEP',
  },
  {
    name: 'the ButtonGroupIndicator is drawn in the color of the label on it',
    file: FILE,
    find: '-z-10\'',
    replace: 'bg-foreground dark:bg-foreground -z-10\'',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'f6b33aa50d47', commit: 'e8ada096' };
