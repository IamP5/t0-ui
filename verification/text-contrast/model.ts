// Which registry parts hold text, and what they sit inside. This is the only hand-written part of
// the check: the class strings themselves are read from the component sources by source.ts.
// Paths are relative to projects/registry/src/ui/.
import type { ColorToken } from '../../packages/theme/src';

/** Where a root part can be placed. Each sets the surface under the part and the text it inherits. */
export interface Container {
  readonly name: string;
  readonly surface: ColorToken;
  readonly text: ColorToken;
}

export const PAGE: Container = { name: 'page', surface: 'background', text: 'foreground' };
export const CARD: Container = { name: 'card', surface: 'card', text: 'card-foreground' };
export const POPOVER: Container = {
  name: 'popover',
  surface: 'popover',
  text: 'popover-foreground',
};
/** For parts an app can put anywhere: on the page, in a card, or in a dialog, popover or menu. */
export const ANYWHERE = [PAGE, CARD, POPOVER] as const;

/** A layer another part draws between this part and its parent while `when` holds. */
export interface Under {
  /** A state of this part, written as its Tailwind variant, such as `data-selected`. */
  readonly when: string;
  readonly cls: string;
  readonly member: string;
  /** The layer is under the text only for this cva variant of `cls`. */
  readonly only?: string;
}

export interface Part {
  readonly file: string;
  /** The exported class. */
  readonly cls: string;
  /** The property holding the class string. Defaults to `classes`. */
  readonly member?: string;
  readonly under?: readonly Under[];
  /** Parts placed inside this one. They inherit its text color and sit on its background. */
  readonly children?: readonly Part[];
}

export interface Root extends Part {
  readonly on: readonly Container[];
}

const part = (file: string, cls: string, rest: Omit<Part, 'file' | 'cls'> = {}): Part => ({
  file,
  cls,
  ...rest,
});

const FIELD = 'field/field.ts';
const MENU = 'menu/menu.ts';
const DIALOG = 'dialog/dialog.ts';
const TABS = 'tabs/tabs.ts';
const CARD_FILE = 'card/card.ts';
const POPOVER_FILE = 'popover/popover.ts';

// ButtonStyle is the look of Button and of every trigger and close part that takes `variant`.
const BUTTON = part('button/button.ts', 'ButtonStyle');

const menuParts: readonly Part[] = [
  part(MENU, 'MenuItem', { children: [part(MENU, 'MenuShortcut')] }),
  part(MENU, 'MenuCheckboxItem'),
  part(MENU, 'MenuRadioItem'),
  part(MENU, 'MenuSubTrigger'),
  part(MENU, 'MenuLabel'),
];

export const ROOTS: readonly Root[] = [
  { ...BUTTON, on: ANYWHERE },
  { ...part('badge/badge.ts', 'Badge'), on: ANYWHERE },
  {
    ...part(CARD_FILE, 'Card', {
      // The demos put buttons in the tinted footers, so buttons are measured there too.
      children: [
        part(CARD_FILE, 'CardDescription'),
        part(CARD_FILE, 'CardFooter', { children: [BUTTON] }),
      ],
    }),
    on: [PAGE],
  },
  {
    ...part(TABS, 'TabsList', {
      children: [
        part(TABS, 'TabsTab', {
          // The default indicator is a pill behind the selected tab. The line indicator is a
          // 2px bar beside the text, so it is not under it.
          under: [
            {
              when: 'data-selected',
              cls: 'TabsList',
              member: 'indicatorClasses',
              only: 'variant=default',
            },
          ],
        }),
      ],
    }),
    on: ANYWHERE,
  },
  { ...part(MENU, 'MenuContent', { children: menuParts }), on: [PAGE] },
  { ...part(MENU, 'MenuSubContent', { children: menuParts }), on: [PAGE] },
  {
    ...part(POPOVER_FILE, 'PopoverContent', {
      children: [part(POPOVER_FILE, 'PopoverDescription')],
    }),
    on: [PAGE],
  },
  {
    ...part(DIALOG, 'DialogContent', {
      children: [
        part(DIALOG, 'DialogDescription'),
        part(DIALOG, 'DialogFooter', { children: [BUTTON] }),
        // The built-in close button. It holds an icon, measured here as if it were text.
        part(DIALOG, 'DialogContent', { member: 'closeClasses' }),
      ],
    }),
    on: [PAGE],
  },
  { ...part('tooltip/tooltip.ts', 'TooltipContent'), on: [PAGE] },
  { ...part('accordion/accordion.ts', 'AccordionTrigger'), on: ANYWHERE },
  { ...part('accordion/accordion.ts', 'AccordionPanel'), on: ANYWHERE },
  {
    ...part(FIELD, 'Field', {
      children: [
        part(FIELD, 'FieldLabel'),
        part(FIELD, 'FieldDescription'),
        part(FIELD, 'FieldError'),
      ],
    }),
    on: ANYWHERE,
  },
  // A choice card: a FieldLabel that wraps a whole Field and tints when its control is checked.
  {
    ...part(FIELD, 'FieldLabel', {
      children: [
        part(FIELD, 'Field', {
          children: [part(FIELD, 'FieldDescription'), part(FIELD, 'FieldError')],
        }),
      ],
    }),
    on: ANYWHERE,
  },
  { ...part('input/input.ts', 'Input'), on: ANYWHERE },
  { ...part('textarea/textarea.ts', 'Textarea'), on: ANYWHERE },
  // The check mark is an icon, measured here as if it were text.
  { ...part('checkbox/checkbox.ts', 'Checkbox'), on: ANYWHERE },
];

/**
 * States of one part that never hold together, each written as its Tailwind variants. The check
 * tries every combination of the variants it finds, so list a combination here when it reports a
 * pair that no real state produces. Say why in a comment beside the entry.
 */
export const IMPOSSIBLE: readonly (readonly string[])[] = [];

/** Members that set a color but never have text on or in them. */
export const NO_TEXT: readonly {
  readonly file: string;
  readonly cls: string;
  readonly member: string;
  readonly why: string;
}[] = [
  {
    file: 'switch/switch.ts',
    cls: 'Switch',
    member: 'classes',
    why: 'the track holds only the thumb',
  },
  {
    file: 'switch/switch.ts',
    cls: 'Switch',
    member: 'thumbClasses',
    why: 'the thumb holds nothing',
  },
  { file: MENU, cls: 'MenuSeparator', member: 'classes', why: 'a 1px line' },
  { file: 'separator/separator.ts', cls: 'Separator', member: 'classes', why: 'a 1px line' },
  {
    file: POPOVER_FILE,
    cls: 'PopoverArrow',
    member: 'classes',
    why: 'an arrow the color of its popover',
  },
  {
    file: DIALOG,
    cls: 'DialogBackdrop',
    member: 'classes',
    why: 'the dim layer behind an opaque dialog',
  },
];

/** Color classes written in a decorator's template, on an element that holds no text. */
export const TEMPLATE_NO_TEXT: readonly {
  readonly file: string;
  readonly cls: string;
  readonly raw: string;
  readonly why: string;
}[] = [
  {
    file: 'tooltip/tooltip.ts',
    cls: 'TooltipContent',
    raw: 'bg-foreground',
    why: 'the arrow, the color of its tooltip',
  },
];
