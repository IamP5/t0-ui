import { PAGE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'morph-select/morph-select.ts';
const SELECT = 'select/select.ts';

// The surface is what the text is on: the element around it is transparent. The parts inside are those
// of the select. The copy of the trigger has the text of a SelectTrigger on a popover, which
// model/select.ts covers.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'MorphSelectContent', {
      member: 'surfaceClasses',
      children: [
        part(SELECT, 'SelectGroupLabel'),
        part(SELECT, 'SelectItem', { under: [{ when: 'data-highlight-target', cls: 'SelectHighlight', member: 'classes' }] }),
      ],
    }),
    on: [PAGE],
  },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'MorphSelectContent', member: 'classes', why: 'the transparent element around the surface, which has the text' },
  { file: FILE, cls: 'MorphSelectContent', member: 'lidClasses', why: 'takes the background off the copy of the trigger, whose text is that of a SelectTrigger on a popover' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the surface draws its text in a faded muted color',
    file: FILE,
    find: 'text-popover-foreground',
    replace: 'text-muted-foreground/60',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '2c6a14a8308c', commit: '487e5ef5' };
