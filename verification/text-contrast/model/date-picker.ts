import { ANYWHERE, PAGE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'date-picker/date-picker.ts';

export const roots: readonly Root[] = [
  // The field: the input and its two buttons sit on an input group, which draws the surface.
  {
    ...part('input-group/input-group.ts', 'InputGroup', {
      children: [part(FILE, 'DatePickerInput', { member: 'groupedClasses' }), part(FILE, 'DatePickerClear'), part(FILE, 'DatePickerTrigger')],
    }),
    on: ANYWHERE,
  },
  { ...part(FILE, 'DatePickerInput'), on: ANYWHERE },
  // A trigger with no input is a button on whatever the picker sits on.
  { ...part(FILE, 'DatePicker', { children: [part(FILE, 'DatePickerTrigger'), part(FILE, 'DatePickerHint')] }), on: ANYWHERE },
  // The calendar is drawn by the grid and the days of `calendar`, whose own model measures them in a
  // popover. Here are the parts this file adds to the same surface.
  {
    ...part(FILE, 'DatePickerContent', {
      slot: 'date-picker-content',
      children: [
        part(FILE, 'DatePickerContent', { member: 'calendarClasses', children: [part(FILE, 'DatePickerContent', { member: 'stepClasses' })] }),
        part(FILE, 'DatePickerPreset'),
      ],
    }),
    on: [PAGE],
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'a chosen preset draws its text in a faded color on the secondary fill',
    file: FILE,
    find: 'data-selected:text-secondary-foreground',
    replace: 'data-selected:text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'a chosen preset names a fill that is not a theme token',
    file: FILE,
    find: 'data-selected:bg-secondary ',
    replace: 'data-selected:bg-brand ',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'c2c10dceb112', commit: '826afece' };
