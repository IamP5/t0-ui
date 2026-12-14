// The rules a registry component must follow, as checks. Each message says what to do instead,
// so the rule is read when it is broken and not before. `pnpm test:packages` runs them.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import ts from 'typescript';

import { motionUtilities } from '../packages/theme/src/motion/compile';

export interface Violation {
  readonly file: string;
  readonly rule: RuleId;
  readonly message: string;
  /** True for a violation that was on main when its rule landed. It is printed and does not fail. */
  readonly recorded?: boolean;
}

export interface SourceText {
  /** Path from the repo root, with forward slashes. */
  readonly path: string;
  readonly text: string;
}

/** The public input and output names a ui-sdk directive declares. */
export interface PrimitiveApi {
  readonly inputs: readonly string[];
  readonly outputs: readonly string[];
}

export type PrimitiveLookup = (module: string, name: string) => PrimitiveApi | undefined;

export const RULES = {
  'theme-framework-free':
    'packages/theme is framework-free TypeScript, so the theme engine runs in any build. Move Angular code to projects/.',
  'component-files':
    'A component is projects/registry/src/ui/<name>/<name>.ts with <name>.spec.ts beside it, and no `.component` suffix.',
  'demo-registered':
    "Add projects/docs/src/app/examples/<name>-demo.ts with a component whose selector is 'docs-<name>-demo'. scripts/gen-examples.ts lists it, and the docs page and the agent guide render it.",
  selector:
    'Selectors are attribute selectors with the t0 prefix, such as `button[t0Button]`, and the attribute is `t0` plus the class name. Class names carry no prefix.',
  'part-name':
    'Name a part after the ui-sdk part it wraps (TabsTab, AccordionPanel, Menu), not after shadcn (TabsTrigger, AccordionContent, DropdownMenu). The names then match the ui-sdk docs and the data-slot in the page. A second part over the same ui-sdk part picks its own name once a part named after it exists in the registry. Decided by the project owner on 2026-12-06.',
  'primitive-alias':
    "Import a ui-sdk class under an alias, `import { Button as ButtonPrimitive } from '@ui-sdk/angular/button'`, so the t0 class can take the plain name.",
  'one-primitive':
    'One ui-sdk part per element. The second one loses its data-slot and agents then see duplicate entries. To give a trigger the button look, compose ButtonStyle, not Button.',
  'forward-all':
    'Forward every input and output the ui-sdk directive declares, so nothing ui-sdk documents is lost on the t0 part.',
  'declared-is-read':
    'A part reads every input() it declares and emits every output(), in its own template, host bindings or class body, or another part of the file reads it from the part it injects, as `drawer.side()`. A declared input nobody reads is what a deleted template binding such as `[side]="side()"` leaves behind: the attribute still compiles on the t0 part and does nothing. Bind it on the element it is for, or delete the declaration.',
  'class-binding':
    "Classes go through one host binding: `readonly userClass = input<ClassValue>('', { alias: 'class' })`, `cn(base, this.userClass())`, and `host: { '[class]': 'classes()' }`. Style from the data-* and aria-* attributes ui-sdk sets, never from a `[class.x]` binding or a MutationObserver.",
  'signal-api':
    'Use signal inputs and outputs. Forward the `value` or `checked` input and its `Change` output from ui-sdk; do not add model(), a decorator input, or a ControlValueAccessor. `[formField]` binds the forwarded pair with no adapter.',
  'behavior-is-ui-sdk':
    'Roles with behavior and keyboard handling come from the ui-sdk directive. Compose it with hostDirectives or use it in the template. A part that hosts no ui-sdk directive may write a static host `role` that is plain structure in the WAI-ARIA taxonomy: a document structure, landmark or live region role with no widget, composite or window role above it, such as `group`, `list`, `listitem`, `region`, `navigation`, `img`, `figure`, `alert`, `status`, `presentation` or `none`. It may write `separator` when the host sets no tabindex, and `link` when the same host object also writes a static `\'aria-disabled\': \'true\'`. A widget, composite or window role, a structure role that owes keys or focus (`application`, `feed`, `toolbar`, `tooltip`, `tabpanel`), a bound `[attr.role]`, a role in a template, a role on a part that hosts a ui-sdk directive and every key handler is reported.',
  'popup-content':
    "A popup content part exposes `state` and provides POPUP_CONTENT from '@/lib/popup' with useExisting, so `*t0PopupLazy` inside it can render on first open. Tooltip content is the exception: it names its trigger, so it is always mounted.",
  'trigger-style':
    "A trigger or close part with no classes of its own adds `{ directive: ButtonStyle, inputs: ['variant', 'size', 'class'] }` to hostDirectives, so `<button t0DialogTrigger variant=\"outline\">` works. A tooltip trigger shares its element with another part and must not.",
  'form-touch':
    "A form control adds `{ directive: FormTouch, outputs: ['touch'] }` from '@/lib/form-touch' to hostDirectives, so a `[formField]` marks its field touched on blur.",
  variants:
    'Variants use class-variance-authority. Export the variants function and a `VariantProps<typeof xVariants>` type next to the component.',
  'soft-destructive':
    'text-destructive on a bg-destructive tint measures 3.97 to 1 in light mode. Use `text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]`, which measures 4.74 or more in both modes.',
  'motion-transition':
    'motion-presence, motion-effects, motion-press and motion-morph set `transition` themselves, colors included. Remove the transition utility beside them.',
  'motion-list-owner':
    'motion-fold, motion-wipe, motion-draw, motion-follow, motion-roll, motion-reveal, motion-collapse and motion-indicator each write the transition of the properties they move. A transition utility or a driver (motion-presence, motion-effects, motion-press, motion-morph) beside one replaces that list, and the motion stops. Only motion-follow works beside a driver. Remove the other utility, or put it on a child or on a wrapper.',
  'motion-timing':
    'Durations, delays and easings come from motion tokens (`duration-motion-*`, `ease-motion-*`, or a motion-* utility), so --motion-speed and the motion level scale them. Reduced motion is handled once in motion.css.',
  'motion-indicator':
    'motion-indicator positions and sizes itself from the ui-sdk indicator variables. Override with --motion-indicator-{left,top,width,height} instead of left, top, width or height utilities.',
  'motion-pseudo':
    'A motion utility that writes a rule for a state of its element, such as `&[data-ending-style]`, cannot stand behind before:, after: or another pseudo-element. No selector may follow one there, so the rule is empty and every app build warns about it. Draw a real element, such as a `<span aria-hidden="true">`, and put the utility on it.',
  'motion-leave':
    'ui-sdk holds an element until its CSS transition ends. Use motion-presence on a ui-sdk part; animate.leave is for elements Angular control flow owns, outside the registry.',
  'needless-component':
    'A part with no markup of its own is a @Directive with hostDirectives. Use @Component only when the template adds an element, such as an icon, an indicator or an inner wrapper.',
  'lab-coverage':
    'Show every variant and state of a component in projects/docs/src/app/examples/<name>-lab.ts, which imports the component. The docs page renders it under the demo, and the demo keeps the one usage to copy.',
  'agent-test':
    "The spec of an interactive component proves an agent can use it: build one bridge with createAgent from '@ui-sdk/angular/agent', read its snapshot() to assert the control is there with a name, and call act() to assert its action works, as switch.spec.ts does. agentEntries and probeBridge from projects/registry/testing/agent.ts count as the snapshot read and the bridge.",
  'pattern-check':
    "ui-sdk tests the WAI-ARIA pattern of its own components, and its testing guide says not to run checkPattern on them. Remove the checkPattern call or the `pattern` option of checkVariants, and write the checkVariants argument as an object literal this rule can read. They are for a primitive this repo defines itself with definePrimitive. An axis or an input named `pattern` is not the option.",
  'primitive-has-agent-key':
    "End every definePrimitive definition with a plain `agent` key, after `slots`, as the ui-sdk skill's references/create-component.md requires: `agent: { actions: ['setValue'] }` names the api methods an agent may call. Without it the bridge guesses actions from method names, and K5 cannot tell the guess from a choice. Write the definition as an object literal with the key spelled out, not behind a spread or a computed name, so this rule can read it.",
  'css-namespace':
    'Everything this project adds to CSS is namespaced --motion-* or --typeset-*. Color tokens keep the shadcn names so third-party themes still apply.',
} as const;

export type RuleId = keyof typeof RULES;

const REGISTRY_SRC = 'projects/registry/src';
const UI_DIR = 'projects/registry/src/ui';
const LIB_DIR = 'projects/registry/src/lib';
const EXAMPLES_DIR = 'projects/docs/src/app/examples';
const UI_SDK = '@ui-sdk/angular/';

/**
 * Components whose specs ran checkPattern on a ui-sdk wrapper when `pattern-check` landed. Their
 * violation is printed as recorded and does not fail. Remove a name once its specs are clean.
 */
export const PATTERN_CHECK_RECORDED: readonly string[] = [];

/** Components with a motion utility on a pseudo-element when `motion-pseudo` landed. Remove a name once it draws a real element. */
export const MOTION_PSEUDO_RECORDED: readonly string[] = ['swipe-actions'];

interface ImportRef {
  readonly module: string;
  readonly imported: string;
  readonly typeOnly: boolean;
}

interface HostDirective {
  readonly local: string;
  readonly inputs: readonly string[];
  readonly outputs: readonly string[];
}

interface Part {
  readonly name: string;
  readonly kind: 'Directive' | 'Component';
  readonly selector: string | undefined;
  readonly hostDirectives: readonly HostDirective[];
  readonly host: ReadonlyMap<string, string>;
  readonly providers: string;
  readonly template: string | undefined;
  readonly members: ReadonlySet<string>;
  readonly takesClass: boolean;
  /** The `input()`, `model()` and `output()` members, and whether the part's own class body names each as `this.<name>`. */
  readonly declared: readonly Declared[];
}

interface Declared {
  readonly name: string;
  readonly kind: 'input' | 'output';
  readonly readInClass: boolean;
}

/** `input`, `input.required`, `model` and `model.required` declare an input, `output` an output. */
function declaredKind(initializer: ts.Expression | undefined): Declared['kind'] | undefined {
  if (!initializer || !ts.isCallExpression(initializer)) return undefined;
  const callee = initializer.expression;
  const name = ts.isPropertyAccessExpression(callee) && callee.name.text === 'required' ? callee.expression : callee;
  if (!ts.isIdentifier(name)) return undefined;
  if (name.text === 'input' || name.text === 'model') return 'input';
  return name.text === 'output' ? 'output' : undefined;
}

/** The names a class body reads as `this.<name>`. */
function readsOfThis(node: ts.Node, found = new Set<string>()): Set<string> {
  if (ts.isPropertyAccessExpression(node) && node.expression.kind === ts.SyntaxKind.ThisKeyword) found.add(node.name.text);
  ts.forEachChild(node, (child) => void readsOfThis(child, found));
  return found;
}

function text(node: ts.Node | undefined): string | undefined {
  return node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : undefined;
}

function property(object: ts.ObjectLiteralExpression, name: string): ts.Expression | undefined {
  for (const member of object.properties) {
    if (ts.isPropertyAssignment(member) && (text(member.name) ?? member.name.getText()) === name) {
      return member.initializer;
    }
  }
  return undefined;
}

function parse(file: SourceText) {
  const source = ts.createSourceFile(file.path, file.text, ts.ScriptTarget.ES2022, true);
  const imports = new Map<string, ImportRef>();
  const constants = new Map<string, ts.Expression>();
  const exported = new Set<string>();
  const exportedTypes: string[] = [];
  const parts: Part[] = [];

  const resolve = (node: ts.Expression | undefined): ts.Expression | undefined =>
    node && ts.isIdentifier(node) ? (constants.get(node.text) ?? node) : node;
  const names = (node: ts.Expression | undefined): string[] => {
    const array = resolve(node);
    if (!array || !ts.isArrayLiteralExpression(array)) return [];
    return array.elements.map((element) => (text(element) ?? '').split(':')[0].trim()).filter(Boolean);
  };

  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
      const clause = statement.importClause;
      const bindings = clause?.namedBindings;
      if (clause && bindings && ts.isNamedImports(bindings)) {
        for (const element of bindings.elements) {
          imports.set(element.name.text, {
            module: statement.moduleSpecifier.text,
            imported: (element.propertyName ?? element.name).text,
            typeOnly: clause.isTypeOnly || element.isTypeOnly,
          });
        }
      }
    }
    const isExported = ts.canHaveModifiers(statement)
      ? (ts.getModifiers(statement) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
      : false;
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (!ts.isIdentifier(declaration.name) || !declaration.initializer) continue;
        constants.set(declaration.name.text, declaration.initializer);
        if (isExported) exported.add(declaration.name.text);
      }
    }
    if (ts.isTypeAliasDeclaration(statement) && isExported) exportedTypes.push(statement.type.getText());
  }

  for (const statement of source.statements) {
    if (!ts.isClassDeclaration(statement) || !statement.name) continue;
    for (const decorator of ts.getDecorators(statement) ?? []) {
      const call = decorator.expression;
      if (!ts.isCallExpression(call) || !['Directive', 'Component'].includes(call.expression.getText())) continue;
      const config = call.arguments[0];
      if (!config || !ts.isObjectLiteralExpression(config)) continue;

      const hostDirectives: HostDirective[] = [];
      const list = resolve(property(config, 'hostDirectives'));
      if (list && ts.isArrayLiteralExpression(list)) {
        for (const element of list.elements) {
          if (ts.isIdentifier(element)) hostDirectives.push({ local: element.text, inputs: [], outputs: [] });
          if (ts.isObjectLiteralExpression(element)) {
            hostDirectives.push({
              local: property(element, 'directive')?.getText() ?? '',
              inputs: names(property(element, 'inputs')),
              outputs: names(property(element, 'outputs')),
            });
          }
        }
      }

      const host = new Map<string, string>();
      const hostNode = property(config, 'host');
      if (hostNode && ts.isObjectLiteralExpression(hostNode)) {
        for (const member of hostNode.properties) {
          if (ts.isPropertyAssignment(member)) {
            host.set(text(member.name) ?? member.name.getText(), member.initializer.getText());
          }
        }
      }

      const members = new Set<string>();
      const declared: Declared[] = [];
      const read = readsOfThis(statement);
      let takesClass = false;
      for (const member of statement.members) {
        if (member.name) members.add(member.name.getText());
        const kind = ts.isPropertyDeclaration(member) ? declaredKind(member.initializer) : undefined;
        if (kind && member.name && ts.isIdentifier(member.name)) {
          declared.push({ name: member.name.text, kind, readInClass: read.has(member.name.text) });
        }
        if (ts.isPropertyDeclaration(member) && /alias:\s*['"]class['"]/.test(member.initializer?.getText() ?? '')) {
          takesClass = true;
        }
      }

      parts.push({
        name: statement.name.text,
        kind: call.expression.getText() as Part['kind'],
        selector: text(property(config, 'selector')),
        hostDirectives,
        host,
        providers: property(config, 'providers')?.getText() ?? '',
        // A template with a `${}` in it is still read as text, so a name in it counts.
        template: text(resolve(property(config, 'template'))) ?? resolve(property(config, 'template'))?.getText(),
        members,
        takesClass,
        declared,
      });
    }
  }

  return { source, imports, constants, exported, exportedTypes, parts };
}

/**
 * Class strings, grouped by the element they style: every string inside one `cn()` or `cva()`
 * call is one group, and so is each `class="..."` in an inline template.
 */
function classGroups(source: ts.SourceFile): string[][] {
  const groups: string[][] = [];
  const strings = (node: ts.Node, into: string[]) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) into.push(node.text);
    else if (ts.isTemplateExpression(node)) {
      into.push(node.head.text, ...node.templateSpans.map((span) => span.literal.text));
    }
    node.forEachChild((child) => strings(child, into));
  };
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node)) return;
    if (ts.isCallExpression(node) && ['cn', 'override', 'cva'].includes(node.expression.getText())) {
      const group: string[] = [];
      strings(node, group);
      groups.push(group);
      return;
    }
    const value = text(node);
    if (value !== undefined) {
      if (value.includes('<')) {
        for (const match of value.matchAll(/\bclass="([^"]*)"/g)) groups.push([match[1]]);
      } else {
        groups.push([value]);
      }
    }
    node.forEachChild(visit);
  };
  visit(source);
  return groups;
}

interface Token {
  readonly variants: readonly string[];
  readonly utility: string;
}

/** Splits `dark:hover:bg-x/10` into its variants and utility. Colons inside brackets stay. */
export function tailwindToken(token: string): Token {
  const pieces: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of token) {
    if (char === '[' || char === '(') depth += 1;
    if (char === ']' || char === ')') depth -= 1;
    if (char === ':' && depth === 0) {
      pieces.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  return { variants: pieces, utility: current };
}

const tokens = (group: readonly string[]) => group.flatMap((value) => value.split(/\s+/).filter(Boolean)).map(tailwindToken);
const within = (inner: readonly string[], outer: readonly string[]) => inner.every((variant) => outer.includes(variant));

const SOFT_TEXT = /^text-\[color:color-mix\(/;
const TINT = /^bg-destructive\/\d+$/;
/**
 * The driver utilities of motion.css: each writes one `transition` for every property the motion
 * layer moves. `motion-morph` is here before packages/theme writes it, so that the first part that
 * uses it is held to the rule.
 */
export const SELF_TRANSITIONING: readonly string[] = ['motion-presence', 'motion-effects', 'motion-press', 'motion-morph'];
/** The utilities that write the transition of their own properties and of no other: see `motion-list-owner`. */
export const LIST_OWNERS: readonly string[] = [
  'motion-fold',
  'motion-wipe',
  'motion-draw',
  'motion-follow',
  'motion-roll',
  'motion-reveal',
  'motion-collapse',
  'motion-indicator',
];
/** Whether a driver may stand beside a list owner: `motion-follow` gives the driver its time for `translate` and `rotate`. */
export const takesDriver = (owner: string) => owner === 'motion-follow';
/** A utility that sets `transition` or one of its longhands by the property list: `transition`, `transition-colors`, `transition-[...]`, `transition-none`. */
export const TRANSITION_UTILITY = /^transition(-|$)/;
const LITERAL_TIMING = /^(duration|delay)-(\d|\[|\()|^ease-(linear|in|out|in-out|\[|\()/;
const INDICATOR_GEOMETRY = /^(left|top|w|h|size|inset(-[xy])?)-[[(].*--(?!motion-indicator-)/;

/** The utilities of motion.css with a rule for a state or a child of their element, read from the stylesheet's own source. */
const NESTING: ReadonlySet<string> = new Set(
  Object.entries(motionUtilities).flatMap(([name, { body }]) => (body.some((item) => typeof item !== 'string' && String(item[0]).includes('&')) ? [name] : [])),
);
const PSEUDO_ELEMENT = /^(before|after|placeholder|file|marker|selection|backdrop|first-letter|first-line|details-content)$|::/;

function classViolations(group: readonly string[]): Array<[RuleId, string]> {
  const found: Array<[RuleId, string]> = [];
  const all = tokens(group);
  const utilities = new Set(all.map((token) => token.utility));

  for (const tint of all.filter((token) => TINT.test(token.utility))) {
    const colors = all.filter(
      (token) =>
        (token.utility === 'text-destructive' || SOFT_TEXT.test(token.utility)) && within(token.variants, tint.variants),
    );
    const depth = Math.max(...colors.map((token) => token.variants.length));
    const winning = colors.filter((token) => token.variants.length === depth);
    if (winning.length > 0 && winning.every((token) => token.utility === 'text-destructive')) {
      found.push(['soft-destructive', [...tint.variants, tint.utility].join(':')]);
    }
  }

  const driver = SELF_TRANSITIONING.find((utility) => utilities.has(utility));
  const owner = LIST_OWNERS.find((utility) => utilities.has(utility));
  const transition = all.find((token) => TRANSITION_UTILITY.test(token.utility));
  if (driver && transition) found.push(['motion-transition', `${transition.utility} beside ${driver}`]);
  if (owner && transition) found.push(['motion-list-owner', `${transition.utility} beside ${owner}`]);
  const alone = LIST_OWNERS.find((utility) => utilities.has(utility) && !takesDriver(utility));
  if (driver && alone) found.push(['motion-list-owner', `${driver} beside ${alone}`]);

  for (const token of all) {
    if (LITERAL_TIMING.test(token.utility)) found.push(['motion-timing', token.utility]);
    if (token.variants.some((variant) => variant === 'motion-reduce' || variant === 'motion-safe')) {
      found.push(['motion-timing', [...token.variants, token.utility].join(':')]);
    }
    const pseudo = NESTING.has(token.utility) && token.variants.find((variant) => PSEUDO_ELEMENT.test(variant));
    if (pseudo) found.push(['motion-pseudo', `${token.utility} behind ${pseudo}:`]);
    if (utilities.has('motion-indicator') && INDICATOR_GEOMETRY.test(token.utility)) {
      found.push(['motion-indicator', token.utility]);
    }
  }
  return found;
}

const SELECTOR = /^[a-z0-9-]*\[(t0[A-Z][A-Za-z0-9]*)\]$/;
const BANNED_CORE = ['Input', 'Output', 'EventEmitter', 'HostBinding', 'HostListener', 'model'];
const BANNED_FORMS = ['ControlValueAccessor', 'NG_VALUE_ACCESSOR'];
const KEY_EVENT = /^\((window:|document:)?key(down|up|press)/;
const TEMPLATE_BEHAVIOR = /\srole=|\[attr\.role\]|\(key(down|up|press)/;
/**
 * The superclass roles of every WAI-ARIA 1.2 role, copied from the "Superclass Role" row of each
 * role in section 5.4 of https://www.w3.org/TR/wai-aria-1.2/#role_definitions. `none` is the
 * synonym of `presentation`.
 */
const ROLE_SUPERCLASSES: Readonly<Record<string, readonly string[]>> = {
  command: ['widget'],
  composite: ['widget'],
  input: ['widget'],
  landmark: ['section'],
  range: ['structure'],
  roletype: [],
  section: ['structure'],
  sectionhead: ['structure'],
  select: ['composite', 'group'],
  structure: ['roletype'],
  widget: ['roletype'],
  window: ['roletype'],
  alert: ['section'],
  alertdialog: ['alert', 'dialog'],
  application: ['structure'],
  article: ['document'],
  banner: ['landmark'],
  blockquote: ['section'],
  button: ['command'],
  caption: ['section'],
  cell: ['section'],
  checkbox: ['input'],
  code: ['section'],
  columnheader: ['cell', 'gridcell', 'sectionhead'],
  combobox: ['input'],
  complementary: ['landmark'],
  contentinfo: ['landmark'],
  definition: ['section'],
  deletion: ['section'],
  dialog: ['window'],
  directory: ['list'],
  document: ['structure'],
  emphasis: ['section'],
  feed: ['list'],
  figure: ['section'],
  form: ['landmark'],
  generic: ['structure'],
  grid: ['composite', 'table'],
  gridcell: ['cell', 'widget'],
  group: ['section'],
  heading: ['sectionhead'],
  img: ['section'],
  insertion: ['section'],
  link: ['command'],
  list: ['section'],
  listbox: ['select'],
  listitem: ['section'],
  log: ['section'],
  main: ['landmark'],
  marquee: ['section'],
  math: ['section'],
  menu: ['select'],
  menubar: ['menu'],
  menuitem: ['command'],
  menuitemcheckbox: ['menuitem'],
  menuitemradio: ['menuitemcheckbox', 'radio'],
  meter: ['range'],
  navigation: ['landmark'],
  none: ['structure'],
  note: ['section'],
  option: ['input'],
  paragraph: ['section'],
  presentation: ['structure'],
  progressbar: ['range', 'widget'],
  radio: ['input'],
  radiogroup: ['select'],
  region: ['landmark'],
  row: ['group', 'widget'],
  rowgroup: ['structure'],
  rowheader: ['cell', 'gridcell', 'sectionhead'],
  scrollbar: ['range', 'widget'],
  search: ['landmark'],
  searchbox: ['textbox'],
  separator: ['structure', 'widget'],
  slider: ['input', 'range'],
  spinbutton: ['composite', 'input', 'range'],
  status: ['section'],
  strong: ['section'],
  subscript: ['section'],
  superscript: ['section'],
  switch: ['checkbox'],
  tab: ['sectionhead', 'widget'],
  table: ['section'],
  tablist: ['composite'],
  tabpanel: ['section'],
  term: ['section'],
  textbox: ['input'],
  time: ['section'],
  timer: ['status'],
  toolbar: ['group'],
  tooltip: ['section'],
  tree: ['select'],
  treegrid: ['grid', 'tree'],
  treeitem: ['listitem', 'option'],
};
/** The abstract roles, section 5.3.1 of the same document. An author never writes one. */
const ABSTRACT_ROLES: readonly string[] = [
  'command',
  'composite',
  'input',
  'landmark',
  'range',
  'roletype',
  'section',
  'sectionhead',
  'select',
  'structure',
  'widget',
  'window',
];
/**
 * Roles the taxonomy files under `structure` that still owe behavior, so they stay with ui-sdk.
 * `application` hands every key to the author, the APG feed and toolbar patterns need key handling
 * and focus management, a tooltip has to show and hide, and a `tabpanel` belongs to a `tab`.
 * `directory` is deprecated in WAI-ARIA 1.2.
 */
const STRUCTURE_WITH_BEHAVIOR: readonly string[] = ['application', 'feed', 'toolbar', 'tooltip', 'tabpanel', 'directory'];

const roleAncestors = (role: string): string[] =>
  (ROLE_SUPERCLASSES[role] ?? []).flatMap((parent) => [parent, ...roleAncestors(parent)]);

/**
 * The roles plain markup may write: every concrete role whose superclass chain reaches `structure`
 * and holds no `widget`, which `composite` extends, and no `window`. That leaves the document
 * structure, landmark and live region roles. None of them takes a key or changes state, so none
 * can stand in for behavior. `separator` is a widget only when it is focusable, and is decided
 * where the host is read. shadcn writes `group` on ButtonGroup, `list` on ItemGroup, and the live
 * region roles on Alert and Spinner, and ui-sdk has no part for any of them.
 */
export const STATIC_ROLES: readonly string[] = Object.keys(ROLE_SUPERCLASSES)
  .filter((role) => {
    const chain = roleAncestors(role);
    return (
      !ABSTRACT_ROLES.includes(role) &&
      !STRUCTURE_WITH_BEHAVIOR.includes(role) &&
      chain.includes('structure') &&
      !chain.includes('widget') &&
      !chain.includes('window')
    );
  })
  .sort();

const staticString = (value: string | undefined) => /^(['"`])([^'"`]*)\1$/.exec(value ?? '')?.[2];
/** A separator with a tabindex is the focusable widget that moves a splitter, which is ui-sdk's. */
const TABINDEX_KEY = /^\[?(attr\.)?tabindex\]?$/i;
/** A link with a static `aria-disabled` of true cannot be operated, so it has no behavior to hand-write. */
const STATIC_TRUE = /^(['"`])true\1$/;

const primitiveKey = (ref: ImportRef) => `${ref.module}#${ref.imported}`;

/**
 * The ui-sdk directives that have a t0 part named after them in `files`, as `module#name`. A part
 * counts only when it hosts the directive whose name it takes.
 */
export function namedPrimitives(files: readonly SourceText[]): ReadonlySet<string> {
  const named = new Set<string>();
  for (const file of files) {
    const { imports, parts } = parse(file);
    for (const part of parts) {
      for (const directive of part.hostDirectives) {
        const ref = imports.get(directive.local);
        if (ref?.module.startsWith(UI_SDK) && ref.imported === part.name) named.add(primitiveKey(ref));
      }
    }
  }
  return named;
}

/**
 * Checks one non-spec file under `projects/registry/src`. `legacyPartNames` are the parts named
 * before the part-name rule, from `legacyPartNames` in the component's meta.json. Renaming one
 * changes a selector users already write. `namedElsewhere` is `namedPrimitives` of the other
 * registry items.
 */
export function checkRegistrySource(
  file: SourceText,
  primitives: PrimitiveLookup,
  legacyPartNames: readonly string[] = [],
  namedElsewhere: ReadonlySet<string> = new Set(),
): Violation[] {
  const violations: Violation[] = [];
  const recorded = (rule: RuleId) => rule === 'motion-pseudo' && MOTION_PSEUDO_RECORDED.some((name) => file.path.startsWith(`${UI_DIR}/${name}/`));
  const report = (rule: RuleId, detail: string) =>
    violations.push({ file: file.path, rule, message: `${detail}. ${RULES[rule]}`, ...(recorded(rule) ? { recorded: true } : {}) });
  const { source, imports, constants, exported, exportedTypes, parts } = parse(file);
  const isComponentFile = file.path.startsWith(`${UI_DIR}/`);
  const namedHere = namedPrimitives([file]);

  const primitiveOf = (local: string) => {
    const ref = imports.get(local);
    if (!ref || !ref.module.startsWith(UI_SDK)) return undefined;
    return { ref, api: primitives(ref.module, ref.imported) };
  };

  for (const [local, ref] of imports) {
    if (ref.module === '@angular/core' && BANNED_CORE.includes(ref.imported)) {
      report('signal-api', `imports ${ref.imported} from @angular/core`);
    }
    if (ref.module === '@angular/forms' && BANNED_FORMS.includes(ref.imported)) {
      report('signal-api', `imports ${ref.imported} from @angular/forms`);
    }
    if (ref.module === '@angular/common' && ref.imported === 'NgClass') report('class-binding', 'imports NgClass');
    if (ref.module.startsWith(UI_SDK) && !ref.typeOnly && primitives(ref.module, ref.imported)) {
      if (local !== `${ref.imported}Primitive`) {
        report('primitive-alias', `${ref.imported} is imported as ${local}, expected ${ref.imported}Primitive`);
      }
    }
  }
  if (/\bMutationObserver\b/.test(file.text)) report('class-binding', 'uses MutationObserver');
  if (/animate\.leave/.test(file.text)) report('motion-leave', 'uses animate.leave');

  for (const part of parts) {
    const hosted = part.hostDirectives.flatMap((directive) => {
      const primitive = primitiveOf(directive.local);
      return primitive ? [{ directive, ...primitive }] : [];
    });
    const composes = (local: string) => part.hostDirectives.find((directive) => directive.local === local);

    if (/^T0/.test(part.name)) report('selector', `class ${part.name} carries the prefix`);
    if (part.selector === undefined) {
      if (isComponentFile && !part.hostDirectives.length && !part.host.size) {
        report('selector', `${part.name} has no selector`);
      }
    } else {
      for (const piece of part.selector.split(',').map((value) => value.trim())) {
        const attribute = SELECTOR.exec(piece)?.[1];
        if (!attribute) report('selector', `${part.name} has selector "${piece}"`);
        else if (attribute !== `t0${part.name}`) {
          report('selector', `${part.name} has selector "${piece}", expected the attribute t0${part.name}`);
        }
      }
    }

    if (part.kind === 'Component' && /^(<ng-content\s*(\/>|><\/ng-content>)\s*)+$/.test(part.template?.trim() ?? '')) {
      report('needless-component', `${part.name} renders only <ng-content />`);
    }

    if (hosted.length > 1) {
      report('one-primitive', `${part.name} hosts ${hosted.map((entry) => entry.ref.imported).join(' and ')}`);
    }
    for (const tag of part.template?.match(/<[a-z][^>]*>/g) ?? []) {
      const sdkParts = tag.match(/\sui[A-Z]\w*/g) ?? [];
      if (sdkParts.length > 1) report('one-primitive', `${part.name} template has ${sdkParts.join(' and').trim()} on one element`);
    }

    for (const { directive, ref, api } of hosted) {
      if (!api) {
        report('forward-all', `${ref.imported} from ${ref.module} has no directive declaration to check ${part.name} against`);
        continue;
      }
      // A second t0 part over one ui-sdk part picks its own name: MenuSubContent over MenuContent
      // in one file, BadgeLink in badge over the Button that ui/button names.
      const named = part.name === ref.imported || legacyPartNames.includes(part.name);
      if (!named && !namedHere.has(primitiveKey(ref)) && !namedElsewhere.has(primitiveKey(ref))) {
        report('part-name', `${part.name} wraps ${ref.imported}`);
      }
      // An input named like the directive is the argument of its `*` form, which t0 parts do not use.
      const missing = [
        ...api.inputs.filter((name) => !/^ui[A-Z]/.test(name) && !directive.inputs.includes(name)),
        ...api.outputs.filter((name) => !directive.outputs.includes(name)),
      ];
      if (missing.length) report('forward-all', `${part.name} does not forward ${missing.join(', ')} of ${ref.imported}`);

      const isFormControl =
        directive.outputs.some((name) => name === 'valueChange' || name === 'checkedChange') &&
        api.inputs.some((name) => name === 'required' || name === 'readOnly');
      if (isFormControl && !composes('FormTouch')?.outputs.includes('touch')) {
        report('form-touch', `${part.name} forwards ${ref.imported} without FormTouch`);
      }

      const isTooltip = ref.module === `${UI_SDK}tooltip`;
      if (/Content$/.test(ref.imported)) {
        if (!part.members.has('state')) report('popup-content', `${part.name} has no \`state\``);
        if (!isTooltip && !/POPUP_CONTENT[\s\S]*useExisting/.test(part.providers)) {
          report('popup-content', `${part.name} does not provide POPUP_CONTENT`);
        }
      }
      if (/(Trigger|Close)$/.test(ref.imported)) {
        const style = composes('ButtonStyle');
        if (isTooltip && style) report('trigger-style', `${part.name} composes ButtonStyle`);
        const styled = ['variant', 'size', 'class'].every((name) => style?.inputs.includes(name));
        if (!isTooltip && !styled && !part.host.has('[class]')) {
          report('trigger-style', `${part.name} has no classes and no ButtonStyle`);
        }
      }
    }

    // What Angular evaluates against the part: its template and the values of its host bindings.
    const bound = [part.template ?? '', ...part.host.values()].join('\n');
    for (const { name, kind, readInClass } of part.declared) {
      if (readInClass) continue;
      const use = kind === 'input' ? '\\s*\\(' : '\\.emit\\s*\\(';
      if (new RegExp(`(?<![\\w.$-])${name}${use}`).test(bound)) continue;
      // Another part of the file reads it from the part it injects, as `drawer.showSwipeHandle()`.
      if (new RegExp(`(?<!\\bthis)\\.${name}${use}`).test(file.text)) continue;
      report(
        'declared-is-read',
        kind === 'input'
          ? `${part.name} declares the input ${name} and nothing reads it: no ${name}() in its template or host bindings, no this.${name} in its class`
          : `${part.name} declares the output ${name} and nothing emits it: no ${name}.emit() in its template or host bindings, no this.${name} in its class`,
      );
    }

    if (part.host.has('[class]') !== part.takesClass) {
      report('class-binding', `${part.name} has ${part.takesClass ? 'a class input but no' : 'no class input for its'} [class] host binding`);
    }
    for (const key of part.host.keys()) {
      if (key === 'class' || key.startsWith('[class.')) report('class-binding', `${part.name} binds host "${key}"`);
      const role = staticString(part.host.get(key));
      const disabledLink = role === 'link' && STATIC_TRUE.test(part.host.get('aria-disabled') ?? '');
      const staticSeparator = role === 'separator' && ![...part.host.keys()].some((name) => TABINDEX_KEY.test(name));
      const structural = role !== undefined && (STATIC_ROLES.includes(role) || staticSeparator || disabledLink);
      const staticRole = key === 'role' && hosted.length === 0 && structural;
      if ((key === 'role' && !staticRole) || key === '[attr.role]' || KEY_EVENT.test(key)) {
        report('behavior-is-ui-sdk', `${part.name} binds host "${key}"`);
      }
    }
    if (part.template && TEMPLATE_BEHAVIOR.test(part.template)) {
      report('behavior-is-ui-sdk', `${part.name} template sets a role or a key handler`);
    }
  }

  const variantFunctions = [...constants].filter(
    ([, initializer]) => ts.isCallExpression(initializer) && initializer.expression.getText() === 'cva',
  );
  if (isComponentFile && variantFunctions.length > 0) {
    const publicOnes = variantFunctions.filter(([name]) => exported.has(name));
    if (publicOnes.length === 0) report('variants', 'no cva() result is exported');
    for (const [name] of publicOnes) {
      if (!exportedTypes.some((type) => type.includes(`VariantProps<typeof ${name}>`))) {
        report('variants', `${name} has no exported VariantProps type`);
      }
    }
  }

  for (const group of classGroups(source)) {
    for (const [rule, detail] of classViolations(group)) report(rule, detail);
  }
  return violations;
}

export function checkThemeSource(file: SourceText): Violation[] {
  const { imports } = parse(file);
  const angular = /from\s+['"]@angular\//.test(file.text) || [...imports.values()].some((ref) => ref.module.startsWith('@angular/'));
  return angular
    ? [{ file: file.path, rule: 'theme-framework-free', message: `imports Angular. ${RULES['theme-framework-free']}` }]
    : [];
}

const CSS_NAMESPACES: Readonly<Record<string, RegExp>> = {
  // Tailwind reads --transition-*, --ease-* and --default-* from @theme to build its utilities.
  'motion.css': /^--(motion|_motion|transition|ease|default)-/,
  'typeset.css': /^--typeset-/,
};

export function checkStylesheet(file: SourceText): Violation[] {
  const allowed = CSS_NAMESPACES[file.path.split('/').pop() ?? ''];
  if (!allowed) return [];
  const declared = new Set([...file.text.matchAll(/(?:^|[;{\s])(--[A-Za-z0-9_-]+)\s*:/g)].map((match) => match[1]));
  return [...declared]
    .filter((name) => !allowed.test(name))
    .map((name) => ({ file: file.path, rule: 'css-namespace' as const, message: `declares ${name}. ${RULES['css-namespace']}` }));
}

/** Reads the input and output names from the `ɵdir` or `ɵcmp` declaration in a ui-sdk `.d.ts`. */
export function primitiveLookup(root: string): PrimitiveLookup {
  const cache = new Map<string, Map<string, PrimitiveApi>>();
  const keys = (node: ts.TypeNode | undefined, pick: (member: ts.PropertySignature) => string | undefined) =>
    node && ts.isTypeLiteralNode(node)
      ? node.members.flatMap((member) => (ts.isPropertySignature(member) ? [pick(member) ?? ''] : [])).filter(Boolean)
      : [];
  const literal = (node: ts.TypeNode | undefined) =>
    node && ts.isLiteralTypeNode(node) && ts.isStringLiteral(node.literal) ? node.literal.text : undefined;

  const load = (path: string): Map<string, PrimitiveApi> => {
    const known = cache.get(path);
    if (known) return known;
    const declared = new Map<string, PrimitiveApi>();
    cache.set(path, declared);
    if (!existsSync(path)) return declared;
    const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.ES2022, true);
    const local = new Map<string, PrimitiveApi>();
    for (const statement of source.statements) {
      if (ts.isClassDeclaration(statement) && statement.name) {
        for (const member of statement.members) {
          if (!ts.isPropertyDeclaration(member) || !/^ɵ(dir|cmp)$/.test(member.name.getText())) continue;
          const type = member.type;
          if (!type || !ts.isTypeReferenceNode(type) || !type.typeArguments) continue;
          local.set(statement.name.text, {
            inputs: keys(type.typeArguments[3], (input) =>
              ts.isTypeLiteralNode(input.type!) ? literal((input.type.members.find((m) => m.name?.getText().includes('alias')) as ts.PropertySignature | undefined)?.type) : undefined,
            ),
            outputs: keys(type.typeArguments[4], (output) => literal(output.type)),
          });
        }
      }
    }
    const sibling = (specifier: ts.Expression) =>
      load(join(dirname(path), (specifier as ts.StringLiteral).text.replace(/\.(ts|js)$/, '') + '.d.ts'));
    for (const statement of source.statements) {
      const bindings = ts.isImportDeclaration(statement) ? statement.importClause?.namedBindings : undefined;
      if (!bindings || !ts.isNamedImports(bindings)) continue;
      const from = sibling((statement as ts.ImportDeclaration).moduleSpecifier);
      for (const element of bindings.elements) {
        const api = from.get((element.propertyName ?? element.name).text);
        if (api) local.set(element.name.text, api);
      }
    }
    for (const statement of source.statements) {
      if (!ts.isExportDeclaration(statement)) continue;
      const from = statement.moduleSpecifier ? sibling(statement.moduleSpecifier) : local;
      if (!statement.exportClause) for (const [name, api] of from) declared.set(name, api);
      else if (ts.isNamedExports(statement.exportClause)) {
        for (const element of statement.exportClause.elements) {
          const api = from.get((element.propertyName ?? element.name).text);
          if (api) declared.set(element.name.text, api);
        }
      }
    }
    for (const statement of source.statements) {
      const isExported = ts.isClassDeclaration(statement) && (ts.getModifiers(statement) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
      if (isExported && statement.name && local.has(statement.name.text)) declared.set(statement.name.text, local.get(statement.name.text)!);
    }
    return declared;
  };

  return (module, name) =>
    module.startsWith(UI_SDK)
      ? load(join(root, 'node_modules/@ui-sdk/angular/dist', `${module.slice(UI_SDK.length)}.d.ts`)).get(name)
      : undefined;
}

function walk(root: string, dir: string): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(root, `${dir}/${entry.name}`) : [`${dir}/${entry.name}`],
  );
}

/**
 * What the spec of an interactive component lacks to be an agent test: a bridge, a read of its
 * snapshot, and a call to `act`. Reads calls, so a name in a comment or a string does not count.
 */
export function agentTestGaps(spec: SourceText): string[] {
  const source = ts.createSourceFile(spec.path, spec.text, ts.ScriptTarget.ES2022, true);
  const called = new Set<string>();
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      if (ts.isIdentifier(callee)) called.add(callee.text);
      else if (ts.isPropertyAccessExpression(callee)) called.add(`.${callee.name.text}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  const has = (...names: string[]) => names.some((name) => called.has(name));
  return [
    ...(has('createAgent', 'probeBridge') ? [] : ['builds no bridge with createAgent()']),
    ...(has('.snapshot', 'agentEntries') ? [] : ['never reads snapshot()']),
    ...(has('.act') ? [] : ['never calls act()']),
  ];
}

/** `call(...)` or `x.call(...)`, by the name called. */
function calledName(node: ts.CallExpression): string | undefined {
  const callee = node.expression;
  if (ts.isIdentifier(callee)) return callee.text;
  return ts.isPropertyAccessExpression(callee) ? callee.name.text : undefined;
}

/** The name of an object literal member, or undefined for a spread and for a computed name. */
function memberName(member: ts.ObjectLiteralElementLike): string | undefined {
  const name = member.name;
  if (!name) return undefined;
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNoSubstitutionTemplateLiteral(name)) return name.text;
  return ts.isComputedPropertyName(name) ? text(name.expression) : undefined;
}

/**
 * How a spec runs ui-sdk's pattern check: a call to `checkPattern`, or the `pattern` option in the
 * object `checkVariants` is called with. Reads calls, so an axis, a variable or an input named
 * `pattern` does not count. An argument it cannot follow to an object literal is reported too.
 */
export function patternCheckUses(spec: SourceText): string[] {
  const source = ts.createSourceFile(spec.path, spec.text, ts.ScriptTarget.ES2022, true);
  const objects = new Map<string, ts.Expression>();
  const calls: ts.CallExpression[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) objects.set(node.name.text, node.initializer);
    if (ts.isCallExpression(node)) calls.push(node);
    ts.forEachChild(node, visit);
  };
  visit(source);

  const unwrap = (node: ts.Expression): ts.Expression =>
    ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node) ? unwrap(node.expression) : node;
  /** Whether the options object holds `pattern`, or undefined when a part of it cannot be read. */
  const holdsPattern = (node: ts.Expression | undefined, seen: readonly string[] = []): boolean | undefined => {
    const value = node && unwrap(node);
    if (value && ts.isIdentifier(value) && !seen.includes(value.text)) return holdsPattern(objects.get(value.text), [...seen, value.text]);
    if (!value || !ts.isObjectLiteralExpression(value)) return undefined;
    let readable = true;
    for (const member of value.properties) {
      if (ts.isSpreadAssignment(member)) {
        const spread = holdsPattern(member.expression, seen);
        if (spread) return true;
        if (spread === undefined) readable = false;
      } else {
        const name = memberName(member);
        if (name === 'pattern') return true;
        if (name === undefined) readable = false;
      }
    }
    return readable ? false : undefined;
  };

  const options = calls.filter((call) => calledName(call) === 'checkVariants').map((call) => holdsPattern(call.arguments[0]));
  return [
    ...(calls.some((call) => calledName(call) === 'checkPattern') ? ['calls checkPattern'] : []),
    ...(options.includes(true) ? ['passes the `pattern` option'] : []),
    ...(options.includes(undefined) ? ['passes checkVariants an argument this rule cannot read for a `pattern` option'] : []),
  ];
}

/**
 * Checks that every `definePrimitive(` call in one source file ends its definition with an `agent`
 * key. A definition whose keys cannot all be read is reported as such and never passed.
 */
export function checkPrimitiveSource(file: SourceText): Violation[] {
  const { source, imports } = parse(file);
  const locals = new Set(['definePrimitive']);
  for (const [local, ref] of imports) if (ref.imported === 'definePrimitive') locals.add(local);

  const violations: Violation[] = [];
  const visit = (node: ts.Node): void => {
    ts.forEachChild(node, visit);
    if (!ts.isCallExpression(node) || !locals.has(calledName(node) ?? '')) return;
    const definition = node.arguments[0];
    const members = definition && ts.isObjectLiteralExpression(definition) ? definition.properties : undefined;
    const names = members?.map(memberName) ?? [];
    const name = members ? (text(property(definition as ts.ObjectLiteralExpression, 'name')) ?? 'a primitive') : 'a primitive';
    const problem = !members
      ? 'is not an object literal, so its keys cannot be read'
      : names.at(-1) === 'agent'
        ? undefined
        : names.includes('agent')
          ? 'has an `agent` key that is not its last key'
          : names.includes(undefined)
            ? 'has a spread or a computed key, so whether it has an `agent` key cannot be read'
            : 'has no `agent` key';
    if (problem) {
      const rule = 'primitive-has-agent-key';
      violations.push({ file: file.path, rule, message: `the definePrimitive definition of ${name} ${problem}. ${RULES[rule]}` });
    }
  };
  visit(source);
  return violations;
}

/** What the repo-level checks need to know about one component file. */
export function componentTraits(file: SourceText) {
  const { imports, parts } = parse(file);
  const sdk = (local: string) => imports.get(local)?.module.startsWith(UI_SDK) ?? false;
  return {
    /** The attribute of every part that hosts a ui-sdk directive, such as `t0DialogTrigger`. */
    sdkAttributes: [
      ...new Set(
        parts
          .filter((part) => part.hostDirectives.some((directive) => sdk(directive.local)))
          .flatMap((part) => [...(part.selector ?? '').matchAll(/\[(\w+)\]/g)].map((match) => match[1]!)),
      ),
    ],
    popup: parts.some((part) => /POPUP_CONTENT/.test(part.providers)),
    form: parts.some((part) => part.hostDirectives.some((directive) => directive.local === 'FormTouch')),
    interactive: parts.some((part) => part.hostDirectives.some((directive) => sdk(directive.local) && directive.outputs.length > 0)),
  };
}

/** Every check, over the source tree at `root`. With `only`, the checks of that one component. */
export function checkRepo(root: string, only?: string): Violation[] {
  const read = (path: string): SourceText => ({ path, text: readFileSync(join(root, path), 'utf8') });
  const readIfThere = (path: string) => (existsSync(join(root, path)) ? read(path).text : undefined);
  const primitives = primitiveLookup(root);
  const violations: Violation[] = [];
  const flag = (file: string, rule: RuleId, detail: string) =>
    violations.push({ file, rule, message: `${detail}. ${RULES[rule]}` });
  const isSource = (path: string) => path.endsWith('.ts') && !path.endsWith('.spec.ts') && !path.endsWith('.test.ts');

  const names = readdirSync(join(root, UI_DIR), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  if (only !== undefined && !names.includes(only)) {
    throw new Error(`T0_ONLY names "${only}", and ${UI_DIR}/${only} does not exist.`);
  }

  // Read for every component even under `only`: a part may take its own name over a ui-sdk part
  // that another item names.
  const named = namedPrimitives(names.flatMap((name) => walk(root, `${UI_DIR}/${name}`).filter(isSource).map(read)));

  for (const name of only === undefined ? names : [only]) {
    const files = readdirSync(join(root, UI_DIR, name));
    const stray = files.filter((file) => file.includes('.component.'));
    if (!files.includes(`${name}.ts`) || !files.includes(`${name}.spec.ts`) || stray.length > 0) {
      violations.push({ file: `${UI_DIR}/${name}`, rule: 'component-files', message: `has ${files.join(', ')}. ${RULES['component-files']}` });
    }
    const demo = `${EXAMPLES_DIR}/${name}-demo.ts`;
    if (!readIfThere(demo)?.includes(`selector: 'docs-${name}-demo'`)) {
      flag(demo, 'demo-registered', `there is no demo with the selector docs-${name}-demo`);
    }
    if (files.includes(`${name}.ts`)) {
      const lab = `${EXAMPLES_DIR}/${name}-lab.ts`;
      if (!readIfThere(lab)?.includes(`@/components/ui/${name}/${name}'`)) flag(lab, 'lab-coverage', `no lab imports ${name}`);
      const traits = componentTraits(read(`${UI_DIR}/${name}/${name}.ts`));
      const specPath = `${UI_DIR}/${name}/${name}.spec.ts`;
      const gaps = traits.interactive ? agentTestGaps({ path: specPath, text: files.includes(`${name}.spec.ts`) ? read(specPath).text : '' }) : [];
      if (gaps.length > 0) flag(specPath, 'agent-test', `${name} has no agent test: its spec ${gaps.join(', ')}`);
    }
    const definesPrimitive = files.some((file) => isSource(file) && /\bdefinePrimitive\s*\(/.test(read(`${UI_DIR}/${name}/${file}`).text));
    for (const file of definesPrimitive ? [] : files.filter((entry) => entry.endsWith('.spec.ts'))) {
      const path = `${UI_DIR}/${name}/${file}`;
      const uses = patternCheckUses(read(path));
      if (uses.length === 0) continue;
      const message = `${uses.join(' and ')} on a component that defines no primitive of its own. ${RULES['pattern-check']}`;
      violations.push({ file: path, rule: 'pattern-check', message, ...(PATTERN_CHECK_RECORDED.includes(name) ? { recorded: true } : {}) });
    }
    const meta = readIfThere(`${UI_DIR}/${name}/${name}.meta.json`);
    const legacy = meta ? ((JSON.parse(meta) as { legacyPartNames?: string[] }).legacyPartNames ?? []) : [];
    for (const path of walk(root, `${UI_DIR}/${name}`).filter(isSource)) {
      violations.push(...checkRegistrySource(read(path), primitives, legacy, named));
      if (only !== undefined) violations.push(...checkPrimitiveSource(read(path)));
    }
  }
  if (only !== undefined) return violations;

  for (const path of walk(root, REGISTRY_SRC).filter(isSource)) {
    violations.push(...checkPrimitiveSource(read(path)));
  }
  for (const path of walk(root, LIB_DIR).filter(isSource)) {
    violations.push(...checkRegistrySource(read(path), primitives, [], named));
  }
  for (const path of walk(root, 'packages/theme').filter((file) => file.endsWith('.ts'))) {
    violations.push(...checkThemeSource(read(path)));
  }
  for (const path of walk(root, 'projects/registry/src/styles').filter((file) => file.endsWith('.css'))) {
    violations.push(...checkStylesheet(read(path)));
  }
  return violations;
}
