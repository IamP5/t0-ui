import { ANYWHERE, part, type Confirmed, type Mutation, type Root, type TemplateNoText } from '../model';

const FILE = 'native-select/native-select.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'NativeSelect', {
      children: [part(FILE, 'NativeSelectOption'), part(FILE, 'NativeSelectOptGroup')],
    }),
    on: ANYWHERE,
  },
];

export const templateNoText: readonly TemplateNoText[] = [
  {
    file: FILE,
    cls: 'NativeSelectWrapper',
    raw: 'text-muted-foreground',
    why: 'the chevron icon, which holds no text',
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the selected text of a NativeSelect takes the color of its selection background',
    file: FILE,
    find: 'selection:bg-primary selection:text-primary-foreground',
    replace: 'selection:bg-primary selection:text-primary',
    expect: 'NEW',
  },
  {
    name: 'the NativeSelect names a selection color that is not a theme token',
    file: FILE,
    find: 'selection:bg-primary selection:text-primary-foreground',
    replace: 'selection:bg-primary selection:text-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'b63e2500a209', commit: '55511186' };
