// Describes shadcn's new-york-v4 style to scripts/style-layer.ts, which writes the stylesheet that
// draws a registry component as new-york-v4 inside an element with the class `style-new-york-v4`.
// ui.shadcn.com draws its blocks, charts and example apps in new-york-v4. See style-layer.ts for
// the three files, the rule kinds and when to run this again.
//
//   pnpm exec tsx scripts/gen-style-new-york-v4.ts --clone <path to apps/v4> [--report]   derive and compile
//   pnpm exec tsx scripts/gen-style-new-york-v4.ts                                        compile only
//
// new-york-v4's class lists are read from registry/new-york-v4/ui/<name>.tsx, and nova's from
// projects/registry/shadcn-classes.json. The stylesheet is about 120 kB, 15 kB compressed.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLOCKS, type Block } from '../projects/docs/src/app/pages/blocks/blocks';
import { housed } from '../verification/class-fidelity/compare';
import { readReactClasses } from './gen-shadcn-classes';
import * as layer from './style-layer';

const UI = 'registry/new-york-v4/ui';

/** The components the blocks, the charts and the example apps of upstream draw. */
const COMPONENTS = [
  'avatar',
  'badge',
  'breadcrumb',
  'button',
  'calendar',
  'card',
  'chart',
  'checkbox',
  'dialog',
  'drawer',
  'dropdown-menu',
  'field',
  'input',
  'label',
  'popover',
  'select',
  'separator',
  'sheet',
  'sidebar',
  'skeleton',
  'switch',
  'table',
  'tabs',
  'toggle',
  'toggle-group',
  'tooltip',
];


/** Radix state attributes as the ui-sdk parts write them. */
/** A pressed toggle. The Angular part writes `data-pressed`, and shadcn-classes.json has the React form of it. */
const PRESSED = /data-\[state=on\]/g;
const localVariant = (token: string) =>
  token
    .replace(/data-\[state=(open|closed|checked|unchecked|indeterminate)\]/g, 'data-$1')
    .replace(/data-\[state=active\]/g, 'data-[selected]')
    .replace(PRESSED, 'data-pressed')
    .replace(/data-\[(disabled|placeholder|highlighted|inset)\]/g, 'data-$1')
    .replace(/data-\[(disabled|inset|active)=true\]/g, 'data-$1')
    .replace(/\[&>\*\]:/g, '*:')

/**
 * Tokens of new-york-v4 the layer does not apply, by slot. The reader lists every string of a
 * part, also the ones a prop chooses between in script (`side === "left" ? "left-0" : "right-0"`),
 * and applying both sides at once would be wrong. Nova's part draws these from a data attribute.
 */
const NOT_APPLIED: Readonly<Record<string, RegExp>> = {
  'sidebar-container': /(^|:)(start|end)-/,
  'sheet-content': /^(inset-[xy]-0|(start|end|top|bottom)-0|h-full|h-auto|w-3\/4|border-[sebt])$/,
  'sidebar-menu-sub-button': /^text-(xs|sm)$/,
  'drawer-content': /^data-\[vaul-/,
};
/** Tokens of nova the layer leaves in place, by slot: the other half of the rows above, and nova's drawer, which swipes on another attribute than vaul's. */
const NOT_UNDONE: Readonly<Record<string, RegExp>> = {
  'sidebar-container': /^data-\[side=/,
  'sheet-content': /^data-\[side=/,
  'sidebar-menu-sub-button': /^data-\[size=(md|sm)\]:text-/,
  'drawer-content': /^data-\[swipe-|^data-nested-open:|^(min-h-0|flex-1|overflow-hidden|overscroll-contain|rounded-\[inherit\]|select-text)$/,
};

/**
 * Where the Angular part of a slot is not `[data-slot=<slot>]`: a ui-sdk primitive names its own
 * slot (`menu-content`, `tabs-tab`), and a part that is a Button, a Toggle or a menu trigger takes
 * that primitive's slot. A sidebar part keeps shadcn's `data-sidebar`, and Button and Badge are
 * known by the `group/*` class of their base, which a trigger styled as a button also carries.
 * `none` is a slot the layer leaves alone.
 */
const LOCAL: Readonly<Record<string, string>> = {
  button: '.group\\/button',
  badge: '.group\\/badge',
  'breadcrumb-link': '[data-slot=breadcrumb-item] > a',
  'dialog-overlay': '[data-slot=dialog-backdrop]',
  'dialog-content': '[data-slot=dialog-content]:not([data-side])',
  'drawer-overlay': '[data-slot=drawer-backdrop]',
  'dropdown-menu-content': '[data-slot=menu-content]',
  'dropdown-menu-sub-content': '[data-slot=menu-content] [data-slot=menu-content]',
  'dropdown-menu-group': '[data-slot=menu-group]',
  'dropdown-menu-label': '[data-slot=menu-group-label]',
  'dropdown-menu-item': '[data-slot=menu-item]',
  'dropdown-menu-checkbox-item': '[data-slot=menu-checkbox-item]',
  'dropdown-menu-radio-item': '[data-slot=menu-radio-item]',
  'dropdown-menu-separator': '[data-slot=menu-separator]',
  'dropdown-menu-shortcut': '[data-slot=menu-shortcut]',
  'dropdown-menu-sub-trigger': '[data-slot=menu-trigger][role=menuitem]',
  'sheet-overlay': 'none',
  'sheet-content': '[data-slot=dialog-content][data-side]',
  'sheet-title': 'none',
  'sheet-description': 'none',
  // Nova's trigger is a Button of size icon-sm, and new-york-v4's passes `size-7`. The second attribute lets it beat the rule of that size.
  'sidebar-trigger': '[data-sidebar=trigger][data-size]',
  'sidebar-rail': '[data-sidebar=rail]',
  'sidebar-input': '[data-sidebar=input]',
  // The sidebar's input passes `h-8` in new-york-v4 and has it in its own classes in nova.
  input: '[data-slot=input]:not([data-sidebar])',
  'sidebar-separator': '[data-sidebar=separator]',
  'sidebar-group-action': '[data-sidebar=group-action]',
  'sidebar-menu-button': '[data-sidebar=menu-button]',
  'sidebar-menu-action': '[data-sidebar=menu-action]',
  'sidebar-menu-sub-button': '[data-sidebar=menu-sub-button]',
  'tabs-trigger': '[data-slot=tabs-tab]',
  'tabs-content': '[data-slot=tabs-panel]',
  'toggle-group-item': '[data-slot=toggle-group] [data-slot=toggle]',
};

/**
 * Where the classes a consumer passes to a component inside the style are written. A block that is
 * the registry's own is never drawn in the style, so its folder is left out. So are the lists every
 * block is named in: a word of a description there, such as `table`, would count as a class. With
 * both out, adding such a block leaves the checked-in stylesheet as it is.
 */
export const consumersOf = (blocks: readonly Block[]): readonly layer.Consumer[] => [
  { folder: 'projects/registry/src/blocks', without: blocks.filter(({ upstream }) => upstream === false).map(({ name }) => name) },
  { folder: 'projects/docs/src/app/pages', without: ['blocks/blocks.ts', 'preview/views.ts'] },
  // The lead demo of the chart page, which upstream draws with new-york-v4's card: `style="new-york-v4"` in content/components/chart.md.
  { folder: 'projects/docs/src/app/examples', only: /^chart-demo\.ts$/ },
];

export const STYLE: layer.StyleLayer = {
  name: 'new-york-v4',
  from: UI,
  components: COMPONENTS,
  consumers: consumersOf(BLOCKS),
  local: LOCAL,
  notApplied: NOT_APPLIED,
  notUndone: NOT_UNDONE,
  read({ clone, name, classes, notes }) {
    const unread: string[] = [];
    const theirParts = readReactClasses(`${name}.tsx`, readFileSync(join(clone, UI, `${name}.tsx`), 'utf8'), unread);
    const theirs = layer.slotsOf(theirParts, (tokens) => housed(tokens.map(localVariant), {}));
    // A ui-sdk part that takes its `data-slot` from the primitive has the slot of new-york-v4's part of the same name.
    // The first element is the part's root in both. The others pair up when both parts have as many.
    const slotOfPart = (part: string, index: number, count: number) => {
      const elements = (theirParts[part]?.elements ?? []).filter((element) => !element.attribute);
      return index === 0 || elements.length === count ? elements[index]?.slot : undefined;
    };
    const ours = layer.slotsOf(classes.components[name]?.parts ?? {}, (tokens) => housed(tokens, classes.rules).map((token) => token.replace(PRESSED, 'data-pressed')), slotOfPart);
    for (const line of unread) notes.push(`unread ${line}`);
    return { theirs, ours };
  },
};

export const SCOPE = layer.scopeOf(STYLE);
export const GENERATED_PATH = layer.generatedPath(STYLE);
export const SOURCE_PATH = layer.sourcePath(STYLE);
export const STYLE_PATH = layer.stylePath(STYLE);
export const reasserted = (root?: string) => layer.reasserted(STYLE, root);
export const compileStyle = (root?: string) => layer.compileStyle(STYLE, root);

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) void layer.main(STYLE).then((code) => process.exit(code));
