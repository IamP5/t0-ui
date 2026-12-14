import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

import {
  RULES,
  STATIC_ROLES,
  agentTestGaps,
  checkPrimitiveSource,
  checkRegistrySource,
  checkRepo,
  namedPrimitives,
  patternCheckUses,
  primitiveLookup,
  tailwindToken,
  type PrimitiveApi,
  type RuleId,
} from './conventions';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('this repo', () => {
  // T0_ONLY=<name> checks one component, so a half-done neighbor does not fail this worker's gate.
  const only = process.env['T0_ONLY'] || undefined;

  it(only ? `follows every convention in ${only}` : 'follows every convention', () => {
    // A recorded violation was on main when its rule landed. `pnpm verify <name>` prints it.
    const fresh = checkRepo(ROOT, only).filter((violation) => !violation.recorded);
    expect(fresh.map((violation) => `${violation.file}: ${violation.message}`)).toEqual([]);
  });

  it('reads the inputs and outputs ui-sdk declares, which forward-all compares against', () => {
    const api = primitiveLookup(ROOT)('@ui-sdk/angular/switch', 'Switch');
    expect(api?.inputs).toEqual(expect.arrayContaining(['checked', 'disabled', 'name']));
    expect(api?.outputs).toEqual(['checkedChange', 'beforeCheckedChange']);
    expect(primitiveLookup(ROOT)('@ui-sdk/angular/switch', 'createSwitchController')).toBeUndefined();
  });
});

const PRIMITIVES: Readonly<Record<string, PrimitiveApi>> = {
  DialogTrigger: { inputs: ['disabled'], outputs: [] },
  DialogContent: { inputs: ['container', 'uiDialogContent'], outputs: [] },
  Switch: { inputs: ['checked', 'required'], outputs: ['checkedChange'] },
  TooltipTrigger: { inputs: [], outputs: [] },
};
const lookup = (_module: string, name: string) => PRIMITIVES[name];

const SOFT = 'text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]';
const VALID = `
import { Component, Directive, computed, forwardRef, inject, input, output } from '@angular/core';
import {
  DialogContent as DialogContentPrimitive,
  DialogTrigger as DialogTriggerPrimitive,
} from '@ui-sdk/angular/dialog';
import { Switch as SwitchPrimitive } from '@ui-sdk/angular/switch';
import { TooltipTrigger as TooltipTriggerPrimitive } from '@ui-sdk/angular/tooltip';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { ButtonStyle } from '@/components/ui/button/button';
import { FormTouch } from '@/lib/form-touch';
import { POPUP_CONTENT } from '@/lib/popup';
import { cn } from '@/lib/utils';

export const dialogVariants = cva('motion-presence motion-fade', {
  variants: { tone: { soft: 'bg-destructive/10 ${SOFT} hover:bg-destructive/20' } },
});
export type DialogVariants = VariantProps<typeof dialogVariants>;

@Directive({
  selector: '[t0DialogTrigger]',
  hostDirectives: [
    { directive: DialogTriggerPrimitive, inputs: ['disabled'] },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class DialogTrigger {}

@Directive({ selector: '[t0TooltipTrigger]', hostDirectives: [TooltipTriggerPrimitive] })
export class TooltipTrigger {}

@Component({
  selector: '[t0DialogContent]',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => DialogContent) }],
  hostDirectives: [{ directive: DialogContentPrimitive, inputs: ['container'] }],
  host: { '[class]': 'classes()' },
  template: \`<ng-content /><span uiTabsIndicator class="motion-indicator"></span>\`,
})
export class DialogContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(DialogContentPrimitive).state;
  protected readonly classes = computed(() => cn(dialogVariants(), this.userClass()));
}

@Directive({
  selector: 'button[t0Switch]',
  hostDirectives: [
    { directive: SwitchPrimitive, inputs: ['checked', 'required'], outputs: ['checkedChange'] },
    { directive: FormTouch, outputs: ['touch'] },
  ],
})
export class Switch {}

// The shape of ToastRegion and Toaster in ui/toast: a ui-sdk component cannot be a host directive,
// so each input is declared here and bound on the element of the template.
@Component({
  selector: '[t0DialogRegion]',
  template: \`
    <section uiDialogRegion [shortcut]="shortcut()" (dismissed)="dismissed.emit($event)">
      <div t0DialogStack [maxVisible]="maxVisible()"></div>
    </section>
  \`,
})
export class DialogRegion {
  readonly shortcut = input<string>();
  readonly maxVisible = input<number>();
  readonly dismissed = output<string>();
}
`;

const rulesFor = (text: string, path = 'projects/registry/src/ui/dialog/dialog.ts') =>
  checkRegistrySource({ path, text }, lookup).map((violation) => violation.rule);

type Break = readonly [rule: RuleId, what: string, from: string | RegExp, to: string];

/** Each utility of motion.css that writes the transition of its own properties alone. */
const OWNERS = ['motion-fold', 'motion-wipe', 'motion-draw', 'motion-follow', 'motion-roll', 'motion-reveal', 'motion-collapse', 'motion-indicator'] as const;

const BREAKS: readonly Break[] = [
  ['selector', 'an element selector', `'[t0DialogTrigger]'`, `'t0-dialog-trigger'`],
  ['selector', 'an attribute that is not the class name', `'button[t0Switch]'`, `'button[t0Toggle]'`],
  ['part-name', 'a shadcn name over a ui-sdk part', /DialogTrigger(\]'|\s\{\})/g, 'DialogOpener$1'],
  ['primitive-alias', 'a ui-sdk class under another alias', /SwitchPrimitive/g, 'UiSwitch'],
  ['one-primitive', 'two ui-sdk parts in hostDirectives', `{ directive: FormTouch, outputs: ['touch'] },`, `{ directive: FormTouch, outputs: ['touch'] }, DialogTriggerPrimitive,`],
  ['one-primitive', 'two ui-sdk parts on a template element', '<span uiTabsIndicator', '<span uiTabsIndicator uiTabsTab'],
  ['forward-all', 'an input left out', `inputs: ['container']`, 'inputs: []'],
  ['forward-all', 'an output left out', `, outputs: ['checkedChange'] }`, `, outputs: [] }`],
  ['declared-is-read', 't3, an input no longer bound on the ui-sdk element of the template', ' [shortcut]="shortcut()"', ''],
  ['declared-is-read', 't4, an input no longer bound on the t0 part of the template', ' [maxVisible]="maxVisible()"', ''],
  ['declared-is-read', 'an input bound to another value', '[shortcut]="shortcut()"', '[shortcut]="maxVisible()"'],
  ['declared-is-read', 'an output nothing emits', ' (dismissed)="dismissed.emit($event)"', ''],
  ['class-binding', 'a class input with no host binding', `host: { '[class]': 'classes()' },`, ''],
  ['class-binding', 'a host binding with no class input', `readonly userClass = input<ClassValue>('', { alias: 'class' });`, ''],
  ['class-binding', 'a state class set from TypeScript', `'[class]': 'classes()'`, `'[class]': 'classes()', '[class.open]': 'state().open'`],
  ['class-binding', 'a MutationObserver', 'export class Switch {}', 'export class Switch { o = new MutationObserver(() => {}); }'],
  ['signal-api', 'model()', 'computed, forwardRef', 'computed, model, forwardRef'],
  ['signal-api', 'a ControlValueAccessor', `import { cn }`, `import { NG_VALUE_ACCESSOR } from '@angular/forms';\nimport { cn }`],
  ['behavior-is-ui-sdk', 'a role on the host', `'[class]': 'classes()'`, `'[class]': 'classes()', role: 'dialog'`],
  ['behavior-is-ui-sdk', 'a key handler in the template', '<ng-content />', '<button (keydown.enter)="go()"></button>'],
  ['popup-content', 'content that does not provide POPUP_CONTENT', /providers: \[.*\],/, ''],
  ['popup-content', 'content with no state', /readonly state = .*;/, ''],
  ['trigger-style', 'a trigger with no ButtonStyle', `{ directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },`, ''],
  ['trigger-style', 'a tooltip trigger with ButtonStyle', 'hostDirectives: [TooltipTriggerPrimitive]', 'hostDirectives: [TooltipTriggerPrimitive, ButtonStyle]'],
  ['form-touch', 'a form control with no FormTouch', `{ directive: FormTouch, outputs: ['touch'] },`, ''],
  ['needless-component', 'a component that renders only its content', /template: `.*`,/, 'template: `<ng-content />`,'],
  ['variants', 'variants with no exported type', /export type DialogVariants.*;/, ''],
  ['variants', 'variants that are not exported', 'export const dialogVariants', 'const dialogVariants'],
  ['soft-destructive', 'text-destructive on a tint', SOFT, 'text-destructive'],
  ['motion-transition', 'a transition beside motion-presence', 'motion-presence motion-fade', 'motion-presence motion-fade transition-opacity'],
  ['motion-transition', 'a transition beside motion-morph', 'motion-presence motion-fade', 'motion-morph transition-[width]'],
  ...OWNERS.map((owner): Break => ['motion-list-owner', `a transition beside ${owner}`, 'motion-presence motion-fade', `${owner} transition-colors`]),
  ...OWNERS.filter((owner) => owner !== 'motion-follow').map(
    (owner): Break => ['motion-list-owner', `a driver beside ${owner}`, 'motion-presence motion-fade', `motion-presence motion-fade ${owner}`],
  ),
  ['motion-timing', 'a literal duration', 'motion-presence motion-fade', 'motion-presence duration-200'],
  ['motion-timing', 'a duration from a variable', 'motion-presence motion-fade', 'motion-presence duration-(--speed)'],
  ['motion-timing', 'a delay from a variable', 'motion-presence motion-fade', 'motion-presence hover:delay-(--wait)'],
  ['motion-timing', 'an easing from a variable', 'motion-presence motion-fade', 'motion-presence ease-(--curve)'],
  ['motion-timing', 'a literal easing', 'motion-presence motion-fade', 'motion-presence ease-in-out'],
  ['motion-timing', 'its own reduced-motion variant', 'motion-presence motion-fade', 'motion-presence motion-reduce:hidden'],
  ['motion-indicator', 'geometry read from the ui-sdk variables', 'class="motion-indicator"', 'class="motion-indicator left-[var(--active-tab-left)]"'],
  ['motion-pseudo', 'a driver on ::before', 'motion-presence motion-fade', 'before:motion-effects'],
  ['motion-pseudo', 'a driver on ::after behind another variant', 'motion-presence motion-fade', 'group-hover:after:motion-morph'],
  ['motion-pseudo', 'a wipe on an arbitrary pseudo-element', 'motion-presence motion-fade', '[&>a::after]:motion-wipe'],
  ['motion-leave', 'animate.leave', '<ng-content />', '<ng-content /><i animate.leave="motion-leave"></i>'],
];

describe('checkRegistrySource', () => {
  it('accepts a file that follows every rule', () => {
    expect(rulesFor(VALID)).toEqual([]);
  });

  it.each(BREAKS)('%s: flags %s', (rule, _what, from, to) => {
    const broken = VALID.replace(from, to);
    expect(broken, 'the fixture did not change').not.toBe(VALID);
    expect(rulesFor(broken)).toContain(rule);
  });

  it('says what to do in the message', () => {
    const [violation] = checkRegistrySource(
      { path: 'projects/registry/src/ui/dialog/dialog.ts', text: VALID.replace(`inputs: ['container']`, 'inputs: []') },
      lookup,
    );
    expect(violation.message).toBe(`DialogContent does not forward container of DialogContent. ${RULES['forward-all']}`);
  });

  it('names the part and the input a deleted template binding leaves unread', () => {
    const messages = (text: string) =>
      checkRegistrySource({ path: 'projects/registry/src/ui/dialog/dialog.ts', text }, lookup).map((violation) => violation.message);
    expect(messages(VALID.replace(' [shortcut]="shortcut()"', ''))).toEqual([
      `DialogRegion declares the input shortcut and nothing reads it: no shortcut() in its template or host bindings, no this.shortcut in its class. ${RULES['declared-is-read']}`,
    ]);
  });

  it('counts an input as read in a host binding, in the class body, and by another part of the file that injects the part', () => {
    const unbound = VALID.replace(' [shortcut]="shortcut()"', '');
    const inHost = unbound.replace(`selector: '[t0DialogRegion]',`, `selector: '[t0DialogRegion]',\n  host: { '[attr.data-shortcut]': 'shortcut()' },`);
    const inClass = unbound.replace('readonly dismissed =', 'protected readonly keys = computed(() => this.shortcut());\n  readonly dismissed =');
    const injected = `${unbound}\n@Directive({ selector: '[t0DialogHint]', host: { '[attr.data-shortcut]': 'region.shortcut()' } })\nexport class DialogHint {\n  protected readonly region = inject(DialogRegion);\n}\n`;
    expect([unbound, inHost, inClass, injected].map((text) => rulesFor(text))).toEqual([['declared-is-read'], [], [], []]);
  });

  it('does not count the same name read by another part on itself', () => {
    const twin = `\n@Component({ selector: '[t0DialogShell]', template: \`<div t0DialogRegion [shortcut]="shortcut()"></div>\` })\nexport class DialogShell {\n  readonly shortcut = input<string>();\n}\n`;
    expect(rulesFor(VALID.replace(' [shortcut]="shortcut()"', '') + twin)).toEqual(['declared-is-read']);
    expect(rulesFor(VALID + twin)).toEqual([]);
  });

  it('excuses a part name only when the component meta lists it as legacy', () => {
    const renamed = VALID.replace(/DialogTrigger(\]'|\s\{\})/g, 'DialogOpener$1');
    const check = (legacy: string[]) =>
      checkRegistrySource({ path: 'projects/registry/src/ui/dialog/dialog.ts', text: renamed }, lookup, legacy).map((v) => v.rule);
    expect(check([])).toContain('part-name');
    expect(check(['DialogOpener'])).not.toContain('part-name');
  });

  describe('a second part over a ui-sdk part that another registry item names', () => {
    const path = 'projects/registry/src/ui/sheet/sheet.ts';
    const opener = (module: string) => `
import { DialogTrigger as DialogTriggerPrimitive } from '${module}';
import { ButtonStyle } from '@/components/ui/button/button';
@Directive({
  selector: '[t0SheetOpener]',
  hostDirectives: [
    { directive: DialogTriggerPrimitive, inputs: ['disabled'] },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class SheetOpener {}
`;
    const elsewhere = namedPrimitives([{ path: 'projects/registry/src/ui/dialog/dialog.ts', text: VALID }]);
    const check = (text: string, named: ReadonlySet<string>) =>
      checkRegistrySource({ path, text }, lookup, [], named).map((violation) => violation.rule);

    it('reads the ui-sdk parts an item names from the parts that host them', () => {
      expect([...elsewhere].sort()).toEqual([
        '@ui-sdk/angular/dialog#DialogContent',
        '@ui-sdk/angular/dialog#DialogTrigger',
        '@ui-sdk/angular/switch#Switch',
        '@ui-sdk/angular/tooltip#TooltipTrigger',
      ]);
    });

    it('lets the part pick its own name', () => {
      expect(check(opener('@ui-sdk/angular/dialog'), elsewhere)).toEqual([]);
    });

    it('flags it when no item names the ui-sdk part', () => {
      expect(check(opener('@ui-sdk/angular/dialog'), new Set())).toEqual(['part-name']);
      const others = new Set([...elsewhere].filter((key) => !key.endsWith('#DialogTrigger')));
      expect(check(opener('@ui-sdk/angular/dialog'), others)).toEqual(['part-name']);
    });

    it('flags it when the part of that name elsewhere hosts another ui-sdk part', () => {
      const impostor = VALID.replace('{ directive: DialogTriggerPrimitive, inputs: [\'disabled\'] },', '');
      const named = namedPrimitives([{ path: 'projects/registry/src/ui/dialog/dialog.ts', text: impostor }]);
      expect(impostor).not.toBe(VALID);
      expect(check(opener('@ui-sdk/angular/dialog'), named)).toEqual(['part-name']);
      expect(check(opener('@ui-sdk/angular/drawer'), elsewhere)).toEqual(['part-name']);
    });
  });

  describe('a role on the host of a part that hosts no ui-sdk directive', () => {
    const plain = (host: string, hostDirectives = '') => `
import { DialogTrigger as DialogTriggerPrimitive } from '@ui-sdk/angular/dialog';
@Directive({ selector: '[t0DialogTrigger]', host: { ${host} }, ${hostDirectives} })
export class DialogTrigger {}
`;

    it.each([
      ['a live region role', ['alert', 'status', 'log', 'timer']],
      ['a role that removes semantics', ['presentation', 'none']],
      ['a document structure role', ['group', 'list', 'listitem', 'img', 'figure', 'term', 'definition', 'heading', 'table', 'rowgroup', 'cell', 'meter']],
      ['a landmark role', ['region', 'navigation', 'banner', 'main', 'search', 'form', 'complementary', 'contentinfo']],
    ])('allows %s when it is static', (_class, roles) => {
      for (const role of roles) {
        expect(rulesFor(plain(`role: '${role}'`)), role).toEqual([]);
        expect(rulesFor(plain(`'role': "${role}"`)), role).toEqual([]);
      }
    });

    it.each([
      ['a widget role', ['button', 'checkbox', 'switch', 'tab', 'option', 'menuitem', 'slider', 'textbox', 'progressbar', 'scrollbar', 'treeitem']],
      ['a structure role with a widget above it', ['row', 'gridcell', 'columnheader', 'rowheader']],
      ['a composite role', ['grid', 'listbox', 'menu', 'menubar', 'radiogroup', 'tablist', 'tree', 'treegrid', 'combobox', 'spinbutton']],
      ['a window role', ['dialog', 'alertdialog']],
      ['a structure role that owes keys or focus', ['application', 'feed', 'toolbar', 'tooltip', 'tabpanel', 'directory']],
      ['an abstract role', ['structure', 'landmark', 'section', 'widget', 'composite', 'window', 'range', 'select']],
      ['a role WAI-ARIA does not define', ['card', 'Group', 'group list', '']],
    ])('flags %s', (_class, roles) => {
      for (const role of roles) {
        expect(rulesFor(plain(`role: '${role}'`)), role).toEqual(['behavior-is-ui-sdk']);
      }
    });

    it('allows exactly the roles whose WAI-ARIA superclass chain is structure with no widget or window', () => {
      expect(STATIC_ROLES).toEqual([
        'alert', 'article', 'banner', 'blockquote', 'caption', 'cell', 'code', 'complementary', 'contentinfo', 'definition',
        'deletion', 'document', 'emphasis', 'figure', 'form', 'generic', 'group', 'heading', 'img', 'insertion', 'list',
        'listitem', 'log', 'main', 'marquee', 'math', 'meter', 'navigation', 'none', 'note', 'paragraph', 'presentation',
        'region', 'rowgroup', 'search', 'status', 'strong', 'subscript', 'superscript', 'table', 'term', 'time', 'timer',
      ]);
    });

    it('allows a static separator only in its form that takes no focus', () => {
      expect(rulesFor(plain(`role: 'separator'`))).toEqual([]);
      expect(rulesFor(plain(`role: 'separator', 'aria-orientation': 'vertical'`))).toEqual([]);
      for (const tabindex of [`tabindex: '0'`, `'tabIndex': '-1'`, `'[attr.tabindex]': 'index()'`, `'[tabIndex]': 'index()'`]) {
        expect(rulesFor(plain(`role: 'separator', ${tabindex}`)), tabindex).toEqual(['behavior-is-ui-sdk']);
      }
    });

    it.each([
      ['any other role', `role: 'dialog'`],
      ['a bound structural role', `'[attr.role]': "'group'"`],
      ['a structural role read from a const', `role: GROUP`],
      ['a structural role built from a template string', 'role: `${kind}`'],
      ['a key handler beside a structural role', `role: 'list', '(keydown.arrowdown)': 'next()'`],
      ['a role that holds alert or status in a longer name', `role: 'alertdialog'`],
      ['a bound role', `'[attr.role]': "'status'"`],
      ['a role read from a const', `role: STATUS`],
      ['a key handler beside an allowed role', `role: 'status', '(keydown.enter)': 'go()'`],
      ['a key handler beside a role that removes semantics', `role: 'presentation', '(keyup)': 'go()'`],
      ['a key handler with no role', `'(keydown.enter)': 'go()'`],
      ['a bound role that removes semantics', `'[attr.role]': "'none'"`],
      ['a link with no aria-disabled', `role: 'link'`],
      ['a link with aria-disabled of false', `role: 'link', 'aria-disabled': 'false'`],
      ['a link with a bound aria-disabled', `role: 'link', '[attr.aria-disabled]': 'true'`],
      ['a link with aria-disabled read from a const', `role: 'link', 'aria-disabled': TRUE`],
      ['a key handler beside a disabled link', `role: 'link', 'aria-disabled': 'true', '(keydown.enter)': 'go()'`],
      ['another role beside a static aria-disabled', `role: 'button', 'aria-disabled': 'true'`],
    ])('flags %s', (_what, host) => {
      expect(rulesFor(plain(host))).toEqual(['behavior-is-ui-sdk']);
    });

    it('allows a static link that a static aria-disabled of true disables', () => {
      expect(rulesFor(plain(`role: 'link', 'aria-disabled': 'true'`))).toEqual([]);
      expect(rulesFor(plain(`'aria-disabled': "true", 'role': "link"`))).toEqual([]);
    });

    it.each([
      ['a role', `<span role="presentation"><ng-content /></span>`],
      ['a structural role', `<span role="group"><ng-content /></span>`],
      ['a disabled link', `<span role="link" aria-disabled="true"><ng-content /></span>`],
      ['a bound role', `<span [attr.role]="'none'"><ng-content /></span>`],
      ['a key handler', `<span (keydown.enter)="go()"><ng-content /></span>`],
    ])('flags %s in a template', (_what, template) => {
      const source = `
@Component({ selector: '[t0DialogTrigger]', template: \`${template}\` })
export class DialogTrigger {}
`;
      expect(rulesFor(source)).toContain('behavior-is-ui-sdk');
    });

    it('flags an allowed role on a part that hosts a ui-sdk directive', () => {
      const hosting = `hostDirectives: [{ directive: DialogTriggerPrimitive, inputs: ['disabled'] }], `;
      const allowedAlone = [`role: 'presentation'`, `role: 'none'`, `role: 'link', 'aria-disabled': 'true'`, `role: 'group'`, `role: 'list'`, `role: 'region'`, `role: 'separator'`];
      for (const host of allowedAlone) {
        expect(rulesFor(plain(`${host}, '[class]': 'classes()'`, hosting))).toContain('behavior-is-ui-sdk');
      }
      expect(rulesFor(plain(`role: 'status', '[class]': 'classes()'`, hosting))).toContain('behavior-is-ui-sdk');
      expect(rulesFor(plain(`role: 'alert', '[class]': 'classes()'`, hosting))).toContain('behavior-is-ui-sdk');
    });
  });

  it('allows text-destructive where a more specific variant swaps it on the tint', () => {
    const item = `cn('data-destructive:text-destructive data-destructive:data-highlighted:bg-destructive/10 data-destructive:data-highlighted:${SOFT}')`;
    expect(rulesFor(item)).toEqual([]);
    expect(rulesFor(`cn('text-destructive hover:bg-destructive/10')`)).toEqual(['soft-destructive']);
  });

  it('allows on a pseudo-element a motion utility that writes no nested rule, and a transition on motion tokens', () => {
    expect(rulesFor(`cn('after:motion-pop before:transition-opacity before:duration-motion-effects before:ease-motion-effects')`)).toEqual([]);
  });

  it('allows motion tokens and overrides of the indicator variables', () => {
    expect(rulesFor(`cn('transition-colors duration-motion-effects ease-motion-effects')`)).toEqual([]);
    expect(rulesFor(`cn('motion-indicator top-auto [--motion-indicator-top:0px]')`)).toEqual([]);
  });

  it('holds a utility that owns its transition list to that list, and to nothing else', () => {
    // With no transition utility beside it, alone or with a driver, it is as it should be.
    expect(rulesFor(`cn('motion-fold')`)).toEqual([]);
    expect(rulesFor(`cn('motion-follow motion-press')`)).toEqual([]);
    // A transition under a variant replaces the list in that state, so it counts too.
    expect(rulesFor(`cn('motion-roll data-dragging:transition-none')`)).toEqual(['motion-list-owner']);
    // Beside a driver as well, each pair is told: the driver with the owner, and the transition with both.
    expect(rulesFor(`cn('motion-wipe motion-effects transition-opacity')`).sort()).toEqual(['motion-list-owner', 'motion-list-owner', 'motion-transition']);
    expect(rulesFor(`cn('motion-follow motion-fold motion-press')`)).toEqual(['motion-list-owner']);
    // A timing token is not a transition utility.
    expect(rulesFor(`cn('motion-draw duration-motion-slow ease-motion-standard')`)).toEqual([]);
  });
});

describe('checkPrimitiveSource', () => {
  const path = 'projects/registry/src/ui/rating/rating.ts';
  const found = (text: string) => checkPrimitiveSource({ path, text }).map((violation) => violation.message.replace(` ${RULES['primitive-has-agent-key']}`, ''));
  const define = (keys: string, call = 'definePrimitive') =>
    `import { definePrimitive } from '@ui-sdk/core';\nexport const rating = ${call}({ name: 'rating', api: () => ({ rate() {} }), slots: (slot) => ({ root: slot({}) }), ${keys} });`;

  it('passes a definition that ends with an agent key', () => {
    expect(found(define(`agent: { actions: ['rate'] }`))).toEqual([]);
    expect(found(define(`'agent': { actions: ['rate'], closed: true }`))).toEqual([]);
    // A spread before the key cannot take it away.
    expect(found(define(`...shared, agent: { actions: ['rate'] }`))).toEqual([]);
  });

  it('flags a definition with no agent key', () => {
    expect(found(define(''))).toEqual(['the definePrimitive definition of rating has no `agent` key.']);
    // A method named like a change gives the bridge an action to guess, which is what K5 cannot see.
    expect(found(define('live: []').replace('rate() {}', 'setValue() {}'))).toEqual(['the definePrimitive definition of rating has no `agent` key.']);
    // `agent` inside a slot or the api is not the key of the definition.
    expect(found(define('live: []').replace('root: slot({})', 'root: slot({}), agent: slot({})'))).toHaveLength(1);
  });

  it('flags an agent key that is not the last key', () => {
    expect(found(define(`agent: { actions: ['rate'] }, live: []`))).toEqual([
      'the definePrimitive definition of rating has an `agent` key that is not its last key.',
    ]);
  });

  it('reports a definition whose agent key is a spread or computed as unreadable, and does not pass it', () => {
    const unreadable = ['the definePrimitive definition of rating has a spread or a computed key, so whether it has an `agent` key cannot be read.'];
    expect(found(define(`...withAgent`))).toEqual(unreadable);
    expect(found(define(`...{ agent: { actions: ['rate'] } }`))).toEqual(unreadable);
    expect(found(define(`[AGENT]: { actions: ['rate'] }`))).toEqual(unreadable);
    expect(found(`export const rating = definePrimitive(definition);`)).toEqual([
      'the definePrimitive definition of a primitive is not an object literal, so its keys cannot be read.',
    ]);
  });

  it('finds the call under an import alias and on a namespace, and checks every call in the file', () => {
    const aliased = define('', 'define').replace('{ definePrimitive }', '{ definePrimitive as define }');
    expect(found(aliased)).toHaveLength(1);
    expect(found(define('', 'core.definePrimitive'))).toHaveLength(1);
    expect(found(`${define(`agent: { actions: [] }`)}\n${define('')}`)).toHaveLength(1);
    expect(found(`// definePrimitive({ name: 'x' })\nconst text = "definePrimitive({})";`)).toEqual([]);
  });

  it('passes the one primitive this repo defines', () => {
    expect(checkRepo(ROOT, 'native-select').filter((violation) => violation.rule === 'primitive-has-agent-key')).toEqual([]);
  });
});

describe('tailwindToken', () => {
  it('keeps colons inside brackets', () => {
    expect(tailwindToken('dark:data-[state=a:b]:text-[color:red]')).toEqual({
      variants: ['dark', 'data-[state=a:b]'],
      utility: 'text-[color:red]',
    });
  });
});

describe('checkRepo', () => {
  const root = mkdtempSync(join(tmpdir(), 't0-conventions-'));
  afterAll(() => rmSync(root, { recursive: true, force: true }));
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };

  it('flags a tree that breaks the layout rules', () => {
    write('projects/registry/src/ui/widget/widget.component.ts', '');
    const outputs = `hostDirectives: [{ directive: SwitchPrimitive, outputs: ['checkedChange'] }, FormTouch]`;
    const popup = `providers: [{ provide: POPUP_CONTENT, useExisting: Sheet }]`;
    write(
      'projects/registry/src/ui/sheet/sheet.ts',
      `import { Switch as SwitchPrimitive } from '@ui-sdk/angular/switch';\n@Directive({ selector: '[t0Sheet]', ${popup}, ${outputs} })\nexport class Sheet {}`,
    );
    // Imports the agent entry and names every call in a comment and a string, and calls none.
    write(
      'projects/registry/src/ui/sheet/sheet.spec.ts',
      `import { createAgent } from '@ui-sdk/angular/agent';\n// createAgent() agent.snapshot() agent.act()\nit('agent.act( works', () => {});`,
    );
    write('projects/registry/src/ui/sheet/sheet.verify.spec.ts', `await checkVariants({ component: 'sheet', axes, pattern: 'dialog' });\nawait checkPattern(root, 'dialog');`);
    write('projects/docs/src/app/examples/sheet-demo.ts', `@Component({ selector: 'docs-drawer-demo' }) export class SheetDemo {}`);
    write('projects/docs/src/app/examples/sheet-lab.ts', `import { Switch } from '@/components/ui/switch/switch';`);
    write('projects/registry/src/lib/utils.ts', '');
    // Outside ui and lib, and with a spec beside it that the rule leaves alone.
    write('projects/registry/src/blocks/rating.ts', `export const rating = definePrimitive({ name: 'rating', slots: () => ({}) });`);
    write('projects/registry/src/blocks/rating.spec.ts', `const mute = definePrimitive({ name: 'mute', slots: () => ({}) });`);
    write('projects/registry/src/styles/motion.css', ':root { --motion-speed: 1; --speed: 2; }');
    write('projects/registry/src/styles/typeset.css', '.typeset { --typeset-size: 1rem; }');
    write('packages/theme/src/index.ts', `import { signal } from '@angular/core';`);

    const found = checkRepo(root)
      .map((violation) => `${violation.rule} ${violation.file}`)
      .filter((line) => !line.endsWith('sheet/sheet.ts'));
    expect(found).toEqual([
      'demo-registered projects/docs/src/app/examples/sheet-demo.ts',
      'lab-coverage projects/docs/src/app/examples/sheet-lab.ts',
      'agent-test projects/registry/src/ui/sheet/sheet.spec.ts',
      'pattern-check projects/registry/src/ui/sheet/sheet.verify.spec.ts',
      'component-files projects/registry/src/ui/widget',
      'demo-registered projects/docs/src/app/examples/widget-demo.ts',
      'primitive-has-agent-key projects/registry/src/blocks/rating.ts',
      'theme-framework-free packages/theme/src/index.ts',
      'css-namespace projects/registry/src/styles/motion.css',
    ]);
  });

  it('says what an agent test lacks, from the calls a spec makes', () => {
    const gaps = (text: string) => agentTestGaps({ path: 'x.spec.ts', text });
    expect(gaps(`import { createAgent } from '@ui-sdk/angular/agent';`)).toEqual([
      'builds no bridge with createAgent()',
      'never reads snapshot()',
      'never calls act()',
    ]);
    expect(gaps(`const agent = createAgent(); agent.snapshot();`)).toEqual(['never calls act()']);
    expect(gaps(`const agent = createAgent(); agent.snapshot(); await agent.act({ steps: [] });`)).toEqual([]);
    expect(gaps(`const bridge = probeBridge(); agentEntries(bridge.agent); await bridge.agent.act({ steps: [] });`)).toEqual([]);
  });

  it('lets a primitive the repo defines itself run the pattern check', () => {
    write('projects/registry/src/ui/stepper/stepper.ts', `export const stepper = definePrimitive({ name: 'stepper' });`);
    write('projects/registry/src/ui/stepper/stepper.spec.ts', `await checkPattern(root, 'toolbar');`);
    expect(checkRepo(root, 'stepper').map((violation) => violation.rule)).not.toContain('pattern-check');
    rmSync(join(root, 'projects/registry/src/ui/stepper'), { recursive: true });
  });

  it('does not take a K3 axis named `pattern` for the option that runs checkPattern', () => {
    write('projects/registry/src/ui/otp/otp.ts', '');
    write('projects/registry/src/ui/otp/otp.spec.ts', '');
    write(
      'projects/registry/src/ui/otp/otp.verify.spec.ts',
      `// The \`pattern\` input: checkPattern( is not called here.
const fieldAxes = {
  pattern: [undefined, 'digits'],
  name: [undefined, 'code'],
} as const;
const template = ({ pattern, name }) => \`<div t0Otp \${attrs({ pattern, name })}></div>\`;
const parts = ({ pattern = 'digits' }) => [{ part: 'the input', attributes: { pattern: pattern } }];
it('K3', async () => {
  await checkVariants({ component: 'otp', axes: fieldAxes, template, parts });
  await checkVariants({ component: 'otp', axes: { pattern: ['digits'] }, template, parts });
});`,
    );
    expect(checkRepo(root, 'otp').map((violation) => violation.rule)).not.toContain('pattern-check');
    rmSync(join(root, 'projects/registry/src/ui/otp'), { recursive: true });
  });

  it('finds a checkPattern call and the `pattern` option of checkVariants, however the spec writes them', () => {
    const uses = (text: string) => patternCheckUses({ path: 'x.verify.spec.ts', text });
    expect(uses(`await checkPattern(root, 'dialog');`)).toEqual(['calls checkPattern']);
    expect(uses(`await testing.checkPattern(root, 'dialog');`)).toEqual(['calls checkPattern']);
    expect(uses(`await checkVariants({ component: 'x', axes, pattern: 'dialog' });`)).toEqual(['passes the `pattern` option']);
    expect(uses(`const pattern = 'dialog';\nawait checkVariants({ component: 'x', axes, pattern });`)).toEqual(['passes the `pattern` option']);
    expect(uses(`await checkVariants({ component: 'x', 'pattern': 'dialog' });`)).toEqual(['passes the `pattern` option']);
    expect(uses(`const config = { component: 'x', pattern: 'dialog' };\nawait checkVariants(config);`)).toEqual(['passes the `pattern` option']);
    expect(uses(`const base = { pattern: 'dialog' };\nawait checkVariants({ ...base, axes });`)).toEqual(['passes the `pattern` option']);
    expect(uses(`await checkVariants({ component: 'x', pattern: 'dialog' });\nawait checkPattern(root, 'dialog');`)).toEqual([
      'calls checkPattern',
      'passes the `pattern` option',
    ]);
  });

  it('finds no pattern check in a name, a comment, a string or another call', () => {
    const uses = (text: string) => patternCheckUses({ path: 'x.verify.spec.ts', text });
    expect(uses(`// checkPattern(root) and pattern: 'dialog'\nit('checkPattern( is not run', () => {});`)).toEqual([]);
    expect(uses(`const axes = { pattern: ['digits'] };\nawait checkVariants({ component: 'x', axes });`)).toEqual([]);
    expect(uses(`await explore({ component: 'x', pattern: 'dialog' });`)).toEqual([]);
    expect(uses(`const base = { axes };\nawait checkVariants({ ...base, component: 'x' });`)).toEqual([]);
  });

  it('reports a checkVariants argument it cannot read, so a hidden `pattern` option does not pass', () => {
    const uses = (text: string) => patternCheckUses({ path: 'x.verify.spec.ts', text });
    const unreadable = ['passes checkVariants an argument this rule cannot read for a `pattern` option'];
    expect(uses(`await checkVariants(config());`)).toEqual(unreadable);
    expect(uses(`await checkVariants({ ...config(), axes });`)).toEqual(unreadable);
    expect(uses(`await checkVariants({ component: 'x', [key]: 'dialog' });`)).toEqual(unreadable);
  });

  it('checks one component when given its name', () => {
    const found = checkRepo(root, 'widget').map((violation) => `${violation.rule} ${violation.file}`);
    expect(found).toEqual([
      'component-files projects/registry/src/ui/widget',
      'demo-registered projects/docs/src/app/examples/widget-demo.ts',
    ]);
    expect(() => checkRepo(root, 'nope')).toThrow(/T0_ONLY names "nope"/);
  });
});

describe('RULES', () => {
  it('has a failing fixture for every rule, so no check passes by never running', () => {
    const layout: RuleId[] = [
      'component-files',
      'demo-registered',
      'lab-coverage',
      'agent-test',
      'pattern-check',
      'primitive-has-agent-key',
      'theme-framework-free',
      'css-namespace',
    ];
    expect([...new Set([...BREAKS.map(([rule]) => rule), ...layout])].sort()).toEqual(Object.keys(RULES).sort());
  });
});
