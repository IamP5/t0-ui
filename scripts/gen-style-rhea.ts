// Describes shadcn's rhea style to scripts/style-layer.ts, which writes the stylesheet that draws
// a registry component as rhea inside an element with the class `style-rhea`. ui.shadcn.com draws
// its landing cards, the preview of its create page and the demos of eight component pages in
// rhea. See style-layer.ts for the three files, the rule kinds and when to run this again.
//
//   pnpm exec tsx scripts/gen-style-rhea.ts --clone <path to apps/v4> [--report]   derive and compile
//   pnpm exec tsx scripts/gen-style-rhea.ts                                        compile only
//
// Rhea and nova are two stylesheets over the same parts: registry/styles/style-rhea.css and
// style-nova.css give each `cn-*` name of registry/bases/ui-sdk/ui its tokens. So both class
// lists come from projects/registry/shadcn-classes.json, which holds the parts and nova's tokens,
// and only the tokens of the `cn-*` names differ: rhea's are read from the clone. Every element
// pairs with itself.
//
// Nova's list is then what the Angular part writes: the house table, and the `classDifferences`
// rows of the component's meta.json. A row turns a token of shadcn's into the token t0 writes, in
// rhea's list too when rhea has the same token, so a decision of this repo holds in both styles.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { housed, readRows, type Row } from '../verification/class-fidelity/compare';
import { readStyle, type ShadcnClasses, type ShadcnElement } from './gen-shadcn-classes';
import * as layer from './style-layer';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHEET = 'registry/styles/style-rhea.css';

/** The registry components the pages inside the style import. gen-style-rhea.test.ts fails when a consumer imports one that is not here. */
export const COMPONENTS = [
  'accordion',
  'alert',
  'alert-dialog',
  'attachment',
  'avatar',
  'badge',
  'breadcrumb',
  'bubble',
  'button',
  'button-group',
  'calendar',
  'card',
  'chart',
  'checkbox',
  'code-block',
  'collapsible',
  'combobox',
  'dialog',
  'drawer',
  'dropdown-menu',
  'empty',
  'field',
  'hover-card',
  'input',
  'input-group',
  'item',
  'kbd',
  'label',
  'marker',
  'message',
  'message-scroller',
  'native-select',
  'popover',
  'progress',
  'radio-group',
  'select',
  'separator',
  'sheet',
  'sidebar',
  'skeleton',
  'slider',
  'spinner',
  'switch',
  'table',
  'tabs',
  'textarea',
  'toast',
  'toggle',
  'toggle-group',
  'tooltip',
  'trace',
];

/** The component pages upstream draws in `base-rhea`: every preview of each. */
export const PAGES = ['attachment', 'bubble', 'code-block', 'drawer', 'marker', 'message', 'message-scroller', 'trace'];

/** The landing cards, the two preview blocks the create page draws, its own sample, and the examples of PAGES. */
export const CONSUMERS: readonly layer.Consumer[] = [
  { folder: 'projects/registry/src/blocks/preview' },
  { folder: 'projects/registry/src/blocks/preview-02' },
  { folder: 'projects/docs/src/app/pages/landing' },
  { folder: 'projects/docs/src/app/create' },
  { folder: 'projects/docs/src/app/examples', only: new RegExp(`^(${PAGES.join('|')})(-demo\\.ts$|/)`) },
];

const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/**
 * Where the Angular part of an element is, when it is not what `selectorOf` works out. The key is
 * `<component>/<Part>#<index of the element in the part>`. `none` is an element the layer leaves
 * alone.
 */
const LOCAL: Readonly<Record<string, string>> = {
  // Known by the `group/*` class of their base, which a trigger styled as a button also carries.
  'button/Button#0': '.group\\/button',
  'badge/Badge#0': '.group\\/badge',
  // The part's inner element has no slot of its own.
  'accordion/AccordionContent#1': '[data-slot=accordion-panel] > div',
  'dialog/DialogContent#1': '[data-slot=dialog-content] > [data-slot=dialog-close]',
  'radio-group/RadioGroupItem#2': '[data-slot=radio-indicator] > span',
  // A part that is a ui-sdk Button, Input or trigger has that primitive's slot, so it is known by its own directive, which Angular leaves on the element as an attribute.
  'code-block/CodeBlockCopyButton#0': '[t0CodeBlockCopyButton]',
  'input-group/InputGroupButton#0': '[t0InputGroupButton]',
  'input-group/InputGroupInput#0': '[t0InputGroupInput]',
  'input-group/InputGroupTextarea#0': '[t0InputGroupTextarea]',
  'trace/TraceCollapsibleTrigger#0': '[t0TraceCollapsibleTrigger]',
  // An item that links somewhere is a ui-sdk Button and has its slot, so it is known by its directive too.
  'item/Item#0': ':is([data-slot=item], [t0ItemLink])',
  'toggle-group/ToggleGroupItem#0': '[data-slot=toggle-group] [data-slot=toggle]',
  // A sidebar part that is a ui-sdk Button keeps shadcn's `data-sidebar`.
  'sidebar/SidebarGroupAction#0': '[data-sidebar=group-action]',
  'sidebar/SidebarMenuAction#0': '[data-sidebar=menu-action]',
  'sidebar/SidebarMenuButton#0': '[data-sidebar=menu-button]',
  'sidebar/SidebarMenuSubButton#0': '[data-sidebar=menu-sub-button]',
};

/** Slots whose Angular part is not `[data-slot=<slot>]`: a sidebar part that is a ui-sdk Button, Input or Separator. */
const LOCAL_SLOT: Readonly<Record<string, string>> = {
  'sidebar-trigger': '[data-sidebar=trigger]',
  'sidebar-rail': '[data-sidebar=rail]',
  'sidebar-input': '[data-sidebar=input]',
  'sidebar-separator': '[data-sidebar=separator]',
};


/** Components of the registry that a part of another component is drawn with. */
const COMPOSED = new Set(['Button', 'Input', 'InputGroup', 'Select', 'Separator', 'Skeleton', 'SheetHeader', 'DialogContent', 'DialogHeader', 'PaginationLink']);

/**
 * The selector of one element of a part, or undefined for an element nothing tells from its
 * siblings. An element with a `data-slot` of its own is known by it. A ui-sdk primitive names
 * its own slot: `MenuPrimitive.MenuContent` is `menu-content`. A part that passes its classes to a
 * `render` prop, or that is another component of the registry, has the slot of its own name.
 */
function selectorOf(component: string, part: string, element: ShadcnElement, index: number): string | undefined {
  const key = `${component}/${part}#${index}`;
  if (LOCAL[key]) return LOCAL[key];
  if (element.slot) return LOCAL_SLOT[element.slot] ?? `[data-slot=${element.slot}]`;
  const tag = element.tag.split('.').at(-1)!.replace(/Primitive$/, '');
  if (element.tag === 'cn()' || (index === 0 && COMPOSED.has(tag))) return `[data-slot=${kebab(part)}]`;
  if (/^[A-Z]/.test(tag) && tag !== 'IconPlaceholder' && !COMPOSED.has(tag)) return `[data-slot=${kebab(tag)}]`;
  return undefined;
}

// The rows as they were before a part wrote `cn-*` names: scripts/gen-style-rhea.rows.json says why.
const ROWS = (JSON.parse(readFileSync(join(ROOT, 'scripts/gen-style-rhea.rows.json'), 'utf8')) as { rows: Record<string, unknown> }).rows;
const rowsOf = (name: string): Row[] => readRows(ROWS[name]).rows;

/** The tokens with each row applied that holds here: shadcn's tokens of the row give way to t0's. */
function recorded(tokens: readonly string[], rows: readonly Row[], part: string, segment: string): string[] {
  let out = [...tokens];
  for (const row of rows) {
    const parts = Array.isArray(row.part) ? row.part : [row.part];
    if (!parts.includes(part) && !parts.includes('*')) continue;
    if (row.variant !== undefined && row.variant !== segment) continue;
    if (!row.shadcn.length || !row.shadcn.every((token) => out.includes(token))) continue;
    out = [...out.filter((token) => !row.shadcn.includes(token)), ...row.t0.filter((token) => !out.includes(token))];
  }
  return out;
}

/** The selector of every key `read` has given the layer. */
const local: Record<string, string> = {};

function slots(component: string, classes: ShadcnClasses, rules: ShadcnClasses['rules'], notes?: string[]): Map<string, layer.SlotTokens> {
  const parts = classes.components[component]?.parts ?? {};
  const rows = rowsOf(component);
  const out = new Map<string, layer.SlotTokens>();
  const tokensOf = (written: readonly string[], part: string, segment: string) => recorded(housed(written, rules), rows, part, segment);
  for (const [name, part] of Object.entries(parts)) {
    const elements = (part.elements ?? []).filter((element) => !element.attribute);
    for (const [index, element] of elements.entries()) {
      const selector = selectorOf(component, name, element, index);
      if (!selector) {
        if (notes && element.tokens.some((token) => /^cn-/.test(token) && (rules[token] ?? []).join(' ') !== (classes.rules[token] ?? []).join(' '))) {
          notes.push(`${component}/${name}#${index} <${element.tag}> differs in rhea and nothing names its element: ${element.tokens.filter((token) => /^cn-/.test(token)).join(' ')}`);
        }
        continue;
      }
      if (selector === 'none') continue;
      // One key per selector, so two parts drawn by one element make one rule.
      const key = `${component}: ${selector}`;
      local[key] = selector;
      const slot = out.get(key) ?? { base: new Set<string>(), variants: {} };
      out.set(key, slot);
      for (const token of tokensOf(element.tokens, name, '')) slot.base.add(token);
      for (const call of element.calls ?? []) {
        const cva = parts[call];
        if (!cva) continue;
        for (const token of tokensOf(cva.base ?? [], call, 'base')) slot.base.add(token);
        for (const [axis, values] of Object.entries(cva.variants ?? {})) {
          const into = (slot.variants[axis] ??= {});
          for (const [value, tokens] of Object.entries(values)) into[value] = tokensOf(tokens, call, `${axis}=${value}`);
        }
      }
    }
  }
  return out;
}

let rhea: { readonly clone: string; readonly rules: Record<string, readonly string[]> } | undefined;

export const STYLE: layer.StyleLayer = {
  name: 'rhea',
  from: SHEET,
  components: COMPONENTS,
  consumers: CONSUMERS,
  local,
  strictLiterals: true,
  read({ clone, name, classes, notes }) {
    if (rhea?.clone !== clone) {
      const read = readStyle(readFileSync(join(clone, SHEET), 'utf8'));
      // A name rhea has no rule for draws nothing there, as a name nova has no rule for draws nothing in nova.
      rhea = { clone, rules: Object.fromEntries([...Object.keys(classes.rules), ...classes.noRule].map((rule) => [rule, read.get(rule) ?? []])) };
    }
    return { theirs: slots(name, classes, rhea.rules, notes), ours: slots(name, classes, classes.rules) };
  },
};

export const SCOPE = layer.scopeOf(STYLE);
export const GENERATED_PATH = layer.generatedPath(STYLE);
export const SOURCE_PATH = layer.sourcePath(STYLE);
export const STYLE_PATH = layer.stylePath(STYLE);
export const reasserted = (root?: string) => layer.reasserted(STYLE, root);
export const compileStyle = (root?: string) => layer.compileStyle(STYLE, root);

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) void layer.main(STYLE).then((code) => process.exit(code));
