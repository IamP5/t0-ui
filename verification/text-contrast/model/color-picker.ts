import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'color-picker/color-picker.ts';
const GROUP = 'input-group/input-group.ts';

// The parts with text are the two inputs. An input stands on the page, or in an input group, which draws
// the surface then and holds an addon, such as the letter of the channel. The area, the sliders, the
// thumbs and the swatches draw colors and no text.
export const roots: readonly Root[] = [
  { ...part(FILE, 'ColorPickerInput'), on: ANYWHERE },
  { ...part(FILE, 'ColorPickerChannelInput'), on: ANYWHERE },
  {
    ...part(GROUP, 'InputGroup', {
      slot: 'input-group',
      children: [
        part(FILE, 'ColorPickerInput', { member: 'groupedClasses' }),
        part(FILE, 'ColorPickerChannelInput', { member: 'groupedClasses' }),
        part(GROUP, 'InputGroupAddon', { children: [part(GROUP, 'InputGroupText'), part('kbd/kbd.ts', 'Kbd')] }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'ColorPickerArea', member: 'classes', why: 'an area shows colors and holds a thumb, which has no text' },
  {
    file: FILE,
    cls: 'ColorPickerEyeDropper',
    member: 'classes',
    why: 'it holds an icon, and its colors are those of a Button, which model/button.ts measures under a label',
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the placeholder of an input in a group at 70% opacity',
    file: FILE,
    find: 'dark:disabled:bg-transparent flex-1',
    replace: 'dark:disabled:bg-transparent flex-1 placeholder:text-muted-foreground/70',
    expect: 'NEW',
  },
  {
    name: 'the number of a channel at 40% opacity',
    file: FILE,
    find: 'tabular-nums [appearance:textfield]',
    replace: 'text-foreground/40 tabular-nums [appearance:textfield]',
    expect: 'NEW',
  },
  {
    name: 'the area loses its background, so its noText entry excuses nothing',
    file: FILE,
    find: 'h-40 w-full bg-muted',
    replace: 'h-40 w-full',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '99b260485990', commit: 'f9e24875' };
