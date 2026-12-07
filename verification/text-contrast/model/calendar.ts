import { ANYWHERE, CARD, PAGE, part, type Confirmed, type Mutation, type Part, type Root } from '../model';

const FILE = 'calendar/calendar.ts';

// The calendar draws `bg-background` under everything in it, and drops it inside a card's content
// and inside a popover. Its `data-slot` comes from the ui-sdk calendar, which
// calendar.verify.spec.ts asserts on the rendered element.
const CALENDAR: Part = part(FILE, 'Calendar', {
  slot: 'calendar',
  children: [
    // Previous and Next: an icon each, measured here as if it were text.
    part(FILE, 'Calendar', { member: 'previousClasses' }),
    part(FILE, 'Calendar', { member: 'nextClasses' }),
    part(FILE, 'CalendarGrid', { member: 'weekdayClasses' }),
    part(FILE, 'CalendarDropdown', {
      children: [
        part(FILE, 'CalendarDropdown', { member: 'labelClasses' }),
        // The browser draws the options of the invisible select on this background.
        part(FILE, 'CalendarDropdown', { member: 'selectClasses' }),
      ],
    }),
    part(FILE, 'CalendarDay', { children: [part(FILE, 'CalendarDay', { member: 'buttonClasses' })] }),
  ],
});

export const roots: readonly Root[] = [
  { ...CALENDAR, on: ANYWHERE },
  { ...part('card/card.ts', 'CardContent', { children: [CALENDAR] }), on: [CARD] },
  {
    ...part('popover/popover.ts', 'PopoverContent', { slot: 'popover-content', children: [CALENDAR] }),
    on: [PAGE],
  },
];

// The day's inner span takes the ghost button classes and its own state classes.
const DAY_STATES = ['data-[selected-single=true]', 'data-[range-start=true]', 'data-[range-end=true]'];
export const impossible: readonly (readonly string[])[] = [
  // No part of a calendar has `aria-expanded`. The ghost button classes style it for a trigger.
  ['aria-expanded'],
  // CalendarDay's template sets `data-range-middle` only on a day that is neither end of the range,
  // and `data-selected-single` only on a selected day outside a range.
  ['data-[range-middle=true]', 'data-[selected-single=true]'],
  ['data-[range-middle=true]', 'data-[range-start=true]'],
  ['data-[range-middle=true]', 'data-[range-end=true]'],
  ['data-[selected-single=true]', 'data-[range-start=true]'],
  ['data-[selected-single=true]', 'data-[range-end=true]'],
  // A selected day under the pointer does exist. One rule then wins the text and the background
  // together: `cascade.ts` picks the `data-[…=true]:` pair in light mode and the `dark:hover:` pair
  // in dark mode, and each of those pairs is measured in the state where only it holds. The check
  // would also pair the text of one rule with the background of the other, which no browser draws.
  // `../calendar-model.test.ts` pins these rows: it reads the compiled CSS and fails when the text
  // and the background of such a day come from two rules, or from a pair the check never measures.
  ...DAY_STATES.map((state) => ['hover', state]),
];

export const mutations: readonly Mutation[] = [
  {
    name: 'a weekday header draws its name at 50% opacity',
    file: FILE,
    find: 'font-normal text-muted-foreground select-none',
    replace: 'font-normal text-muted-foreground/50 select-none',
    expect: 'NEW',
  },
  {
    name: 'a selected day draws its number in the muted text color on the primary color',
    file: FILE,
    find: 'data-[selected-single=true]:text-primary-foreground',
    replace: 'data-[selected-single=true]:text-muted-foreground',
    expect: 'NEW',
  },
  {
    name: 'a day outside the month draws its number at 40% opacity',
    file: FILE,
    find: "'data-outside:text-muted-foreground'",
    replace: "'data-outside:text-muted-foreground/40'",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '674283e98a61', commit: '9b84529' };
