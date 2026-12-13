// K6, class fidelity. The comparison and the house table on small inputs, then the rule on this
// repo: every component matches shadcn or fails as recorded, the seven one-line breaks that the
// wave-1 verifier got past `pnpm verify` each fail it now, and so do the breaks of the wave-2
// verifier that put the classes of a part in another file.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { checkFolder, loadContext, unpairedBy, verdict } from '../verification/class-fidelity/check';
import { compare, housed, readRows, type Input } from '../verification/class-fidelity/compare';
import { HOUSE, variantsOf } from '../verification/class-fidelity/house';
import { RECORDED } from '../verification/class-fidelity/recorded';
import { extractUnits, type Token, type Unit } from '../verification/class-tokens/extract';
import { SOURCE_UI_DIR } from '../verification/ui-dir';
import { IMPORT_BREAKS, LIB, breaksIn } from './class-imports.fixture';
import { readReactClasses, readStyle } from './gen-shadcn-classes';
import { K6_LINES, checkVerdict } from './verify';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const disk = (path: string) => (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), 'utf8') : undefined);

const token = (text: string): Token => ({ file: 'x.ts', token: text, start: -1, line: 1, where: 'x' });
const part = (name: string, tokens: string): Unit => ({ name, kind: 'part', segments: { '': tokens.split(' ').filter(Boolean).map(token) } });
const input = (shadcn: string, t0: string, rows?: unknown): Input => ({
  parts: { Card: { exported: true, elements: [{ tag: 'div', tokens: shadcn.split(' ').filter(Boolean) }] } },
  rules: { 'cn-card': ['rounded-xl', 'border'] },
  units: [part('Card', t0)],
  standIn: (name) => name,
  rows,
});

describe('the oracle generator', () => {
  it('reads the @apply list of each cn-* rule', () => {
    const style = readStyle('.style-nova {\n  .cn-card {\n    @apply rounded-xl border;\n  }\n  .cn-kbd {\n    @apply h-5;\n  }\n}');
    expect(style.get('cn-card')).toEqual(['rounded-xl', 'border']);
    expect(style.get('cn-kbd')).toEqual(['h-5']);
  });

  it('reads classes per element, per cva variant value, and skips a string that is compared', () => {
    const unread: string[] = [];
    const parts = readReactClasses(
      'x.tsx',
      `const xVariants = cva("cn-x inline-flex", { variants: { size: { sm: "h-7", lg: "h-9 px-3" } } })
       function X({ className, size, side }) {
         return <div data-slot="x" className={cn(xVariants({ size }), side === "left" && "pl-2", className)}><span className="sr-only" /></div>
       }
       export { X, xVariants }`,
      unread,
    );
    expect(unread).toEqual([]);
    expect(parts['xVariants']).toEqual({ exported: true, base: ['cn-x', 'inline-flex'], variants: { size: { sm: ['h-7'], lg: ['h-9', 'px-3'] } } });
    expect(parts['X']!.elements).toEqual([
      { tag: 'div', slot: 'x', tokens: ['pl-2'], calls: ['xVariants'] },
      { tag: 'span', tokens: ['sr-only'] },
    ]);
  });
});

describe('per-part reading of an Angular file', () => {
  const file = `
    const shared = 'flex gap-1';
    export const xVariants = cva('inline-flex', { variants: { size: { sm: 'h-7', lg: 'h-9' } } });
    @Directive({ host: { '[class]': 'classes()' } })
    export class A { protected readonly classes = computed(() => cn(shared, 'p-1', this.userClass())); }
    @Directive({ host: { '[class]': 'classes()' } })
    export class B { protected readonly classes = computed(() => cn(shared, xVariants({ size: this.size() }))); }
  `;
  const units = extractUnits('x.ts', () => file);
  const of = (name: string, segment = '') => units.find((unit) => unit.name === name)!.segments[segment]!.map((entry) => entry.token);

  it('gives a shared const to every part that names it', () => {
    expect(of('A')).toEqual(['flex', 'gap-1', 'p-1']);
    expect(of('B')).toEqual(['flex', 'gap-1']);
  });

  it('splits a cva function into its base and each variant value', () => {
    expect(of('xVariants', 'base')).toEqual(['inline-flex']);
    expect(of('xVariants', 'size=lg')).toEqual(['h-9']);
  });
});

describe('the house table', () => {
  it('splits a token at each colon outside brackets', () => {
    expect(variantsOf('dark:data-[side=top]:has-[a:hover]:h-4')).toEqual(['dark', 'data-[side=top]', 'has-[a:hover]', 'h-4']);
  });

  it('turns disabled: and aria-disabled: into data-disabled:, once', () => {
    expect(housed(['disabled:opacity-50', 'aria-disabled:opacity-50', 'dark:disabled:bg-input/80'], {})).toEqual(['data-disabled:opacity-50', 'dark:data-disabled:bg-input/80']);
  });

  it('keeps a token of shadcn that t0 writes as it is, such as disabled: on a native input', () => {
    expect(housed(['disabled:opacity-50'], {}, new Set(['disabled:opacity-50']))).toEqual(['disabled:opacity-50']);
  });

  it('turns the tw-animate-css tokens of a popup into the motion utilities, and drops its duration', () => {
    const written = ['cn-popup', 'data-open:animate-in', 'data-closed:animate-out', 'data-open:fade-in-0', 'data-closed:zoom-out-95', 'data-[side=top]:slide-in-from-bottom-2', 'data-[side=left]:slide-in-from-right-2'];
    expect(housed(written, { 'cn-popup': ['duration-100', 'rounded-lg'] })).toEqual(['rounded-lg', 'motion-presence', 'motion-fade', 'motion-zoom', 'motion-slide']);
  });

  it('keeps a duration on a part that does not animate in', () => {
    expect(housed(['transition-opacity', 'duration-150'], {})).toEqual(['transition-opacity', 'duration-150']);
  });

  it('turns data-vertical into data-[orientation=vertical], also inside a group variant', () => {
    expect(housed(['data-vertical:flex-col', 'group-data-horizontal/tabs:h-8', 'group-has-data-horizontal/field:text-balance'], {})).toEqual([
      'data-[orientation=vertical]:flex-col',
      'group-data-[orientation=horizontal]/tabs:h-8',
      'group-has-data-[orientation=horizontal]/field:text-balance',
    ]);
  });

  it('keeps the hooks of the menu color as names, with or without a rule, and expands every other cn-* name', () => {
    const rules = { 'cn-menu-translucent': ['bg-popover/70'], 'cn-card': ['border'] };
    expect(housed(['cn-menu-target', 'cn-menu-translucent', 'cn-card', 'cn-no-rule', 'cn-font-heading'], rules)).toEqual(['cn-menu-target', 'cn-menu-translucent', 'border', 'font-heading']);
  });

  it('gives every row a reason', () => {
    for (const row of HOUSE) expect(row.reason.length).toBeGreaterThan(20);
  });
});

describe('the comparison', () => {
  it('passes a part that writes the tokens of shadcn, in any order', () => {
    expect(compare(input('cn-card flex p-4', 'p-4 flex cn-card')).findings).toEqual([]);
  });

  it('compares a cn-* name as the name: a part that writes what the name draws does not match', () => {
    expect(compare(input('cn-card flex p-4', 'p-4 border flex rounded-xl')).findings).toEqual(['Card: shadcn writes, t0 does not: cn-card', 'Card: t0 writes, shadcn does not: border rounded-xl']);
    expect(compare(input('cn-card flex', 'cn-kbd flex')).findings).toEqual(['Card: shadcn writes, t0 does not: cn-card', 'Card: t0 writes, shadcn does not: cn-kbd']);
  });

  it('asks for no name that no style has a rule for, and fails on one a part writes', () => {
    expect(compare(input('cn-card cn-nothing flex', 'cn-card flex')).findings).toEqual([]);
    expect(compare(input('cn-card cn-nothing flex', 'cn-card cn-nothing flex')).findings).toEqual(['Card: t0 writes, shadcn does not: cn-nothing']);
    // `ruled` is the list of projects/registry/style-report.json: a name another style draws is written.
    expect(compare({ ...input('cn-card cn-other flex', 'cn-card flex'), ruled: new Set(['cn-card', 'cn-other']) }).findings).toEqual(['Card: shadcn writes, t0 does not: cn-other']);
  });

  it('writes the names the house table rewrites as what it rewrites them to', () => {
    expect(compare(input('cn-card cn-font-heading cn-rtl-flip cn-menu-target', 'cn-card font-heading rtl:rotate-180 cn-menu-target')).findings).toEqual([]);
    // A hook of the menu color is a class the part must write: no style writes it out, and the theme's stylesheet names it.
    expect(compare(input('cn-card cn-menu-target cn-menu-translucent', 'cn-card')).findings).toHaveLength(1);
    expect(compare(input('cn-card cn-font-heading', 'cn-card cn-font-heading')).findings).toEqual(['Card: shadcn writes, t0 does not: font-heading', 'Card: t0 writes, shadcn does not: cn-font-heading']);
  });

  it('reports a token only one side writes, per part, with the row that would record it', () => {
    const result = compare(input('cn-card flex h-9', 'cn-card flex h-8'));
    expect(result.findings).toEqual(['Card: shadcn writes, t0 does not: h-9', 'Card: t0 writes, shadcn does not: h-8']);
    expect(result.suggestions).toEqual([{ part: 'Card', shadcn: ['h-9'], t0: ['h-8'], reason: '' }]);
  });

  it('counts: a token a part writes twice must be written twice', () => {
    const twice: Input = { ...input('', 'flex'), parts: { Card: { exported: true, elements: [{ tag: 'div', tokens: ['flex'] }, { tag: 'span', tokens: ['flex'] }] } } };
    expect(compare(twice).findings).toEqual(['Card: shadcn writes, t0 does not: flex']);
  });

  it('compares a cva function per variant value', () => {
    const cva: Input = {
      parts: { xVariants: { exported: true, base: ['inline-flex'], variants: { size: { sm: ['h-7'], lg: ['h-9'] } } } },
      rules: {},
      units: [{ name: 'xVariants', kind: 'cva', segments: { base: [token('inline-flex')], 'size=sm': [token('h-9')], 'size=lg': [token('h-7')] } }],
      standIn: (name) => name,
      rows: undefined,
    };
    expect(compare(cva).findings).toEqual([
      'xVariants size=sm: shadcn writes, t0 does not: h-7',
      'xVariants size=sm: t0 writes, shadcn does not: h-9',
      'xVariants size=lg: shadcn writes, t0 does not: h-9',
      'xVariants size=lg: t0 writes, shadcn does not: h-7',
    ]);
  });

  it('reports every token of a local part that stands in for no shadcn part', () => {
    const extra: Input = { ...input('flex', 'flex'), units: [part('Card', 'flex'), part('CardExtra', 'p-2')] };
    expect(compare(extra).findings).toEqual(['CardExtra: t0 writes, shadcn does not: p-2']);
  });

  it('names a shadcn part that writes classes and has no local part, and does not fail on it', () => {
    const result = compare({ ...input('flex', 'flex'), standIn: () => undefined, units: [] });
    expect(result.uncompared).toEqual(['Card']);
    expect(result.findings).toEqual([]);
  });

  it('does not name a shadcn part whose classes draw nothing, a cn-* name with no rule, and names one that writes a hook of the menu color', () => {
    const result = compare({ ...input('cn-no-rule', ''), standIn: () => undefined, units: [] });
    expect(result.uncompared).toEqual([]);
    expect(compare({ ...input('cn-no-rule cn-menu-target', ''), standIn: () => undefined, units: [] }).uncompared).toEqual(['Card']);
  });
});

describe('the reason a shadcn part is not compared', () => {
  const local = (t0: string) => ({ folder: 'x', exports: [], variants: {}, names: [{ shadcn: '`XCancel`', t0 }] });

  it('says that a shadcnNames row with more names on one side pairs none', () => {
    const why = unpairedBy('XCancel', local('`t0XClose`. It takes a `variant` and a `value`'), new Set(['XClose']));
    expect(why).toContain('1 name in backticks under "shadcn" (`XCancel`) and 3 under "t0" (`t0XClose`, `variant`, `value`)');
    expect(why).toContain('pairs none unless both cells hold the same number');
  });

  it('says that the paired name is no part of the folder', () => {
    expect(unpairedBy('XCancel', local('`t0XGone`'), new Set(['XClose']))).toContain('pairs it with `XGone`, and no part or cva function of the folder has that name');
  });

  it('says nothing when the row pairs it, or when no row names it', () => {
    expect(unpairedBy('XCancel', local('`t0XClose`'), new Set(['XClose']))).toBeUndefined();
    expect(unpairedBy('XOther', local('`t0XClose`'), new Set(['XClose']))).toBeUndefined();
  });
});

describe('classDifferences rows', () => {
  const row = { part: 'Card', shadcn: ['h-9'], t0: ['h-8'], reason: 'K1 asks for the smaller height' };

  it('accounts for a difference with a row that names the part and the tokens of each side', () => {
    expect(compare(input('flex h-9', 'flex h-8', [row])).findings).toEqual([]);
  });

  it('accounts for the same difference in several parts with one row, by a list of parts or by *', () => {
    const two = (rows: unknown): Input => ({
      ...input('', '', rows),
      parts: { A: { exported: true, elements: [{ tag: 'div', tokens: ['h-7'] }] }, B: { exported: true, elements: [{ tag: 'div', tokens: ['h-7'] }] } },
      units: [part('A', 'h-8'), part('B', 'h-8')],
    });
    expect(compare(two([{ part: ['A', 'B'], shadcn: ['h-7'], t0: ['h-8'], reason: 'taller' }])).findings).toEqual([]);
    expect(compare(two([{ part: '*', shadcn: ['h-7'], t0: ['h-8'], reason: 'taller' }])).findings).toEqual([]);
  });

  it('fails a row that accounts for nothing, so a fixed difference takes its row with it', () => {
    const [finding] = compare(input('flex h-9', 'flex h-9', [row])).findings;
    expect(finding).toContain('classDifferences[0] accounts for nothing in Card');
    expect(finding).toContain('Delete the row');
  });

  it('fails a row whose tokens differ only in part: the row must say exactly what differs', () => {
    const findings = compare(input('flex h-9', 'flex h-7', [row])).findings;
    expect(findings[0]).toContain('classDifferences[0] accounts for nothing in Card');
    expect(findings.slice(1)).toEqual(['Card: shadcn writes, t0 does not: h-9', 'Card: t0 writes, shadcn does not: h-7']);
  });

  it('fails a row that names a part the component does not have', () => {
    expect(compare(input('flex h-9', 'flex h-8', [{ ...row, part: 'CardTitle' }])).findings[0]).toContain('there is no such part');
  });

  it('tells a row in the old prose form how to write the new form', () => {
    const old = [{ shadcn: '`h-9` on the card', t0: '`h-8`', reason: 'K1' }];
    const { rows, problems } = readRows(old);
    expect(rows).toEqual([]);
    expect(problems[0]).toContain('classDifferences[0] is in the old form');
    expect(problems[0]).toContain('"part": "<shadcn\'s name of the part>", "shadcn": ["<token only shadcn writes>"], "t0": ["<token only t0 writes>"], "reason": "<why>"');
    expect(problems[0]).toContain('verification/class-fidelity/check.ts --only <name>');
    // The difference the old row meant is still open, so the component fails twice over.
    expect(compare(input('flex h-9', 'flex h-8', old)).findings).toHaveLength(3);
  });

  it('refuses a row with no reason, no part, or no token', () => {
    expect(readRows([{ ...row, reason: ' ' }]).problems[0]).toContain('has no "reason"');
    expect(readRows([{ shadcn: ['h-9'], t0: [], reason: 'x' }]).problems[0]).toContain('has no "part"');
    expect(readRows([{ part: 'Card', shadcn: [], t0: [], reason: 'x' }]).problems[0]).toContain('names no token');
    expect(readRows([{ part: 'Card', shadcn: ['h-9 px-2'], t0: [], reason: 'x' }]).problems[0]).toContain('one token per entry');
  });
});

describe('the record of failures on main', () => {
  const record = { card: ['Card: t0 writes, shadcn does not: h-8'] };

  it('fails a component that is not listed on any finding', () => {
    expect(verdict('badge', ['Badge: t0 writes, shadcn does not: h-8'], record).outcome).toBe('FAIL');
    expect(verdict('badge', [], record).outcome).toBe('PASS');
  });

  it('passes a listed component that fails exactly as recorded', () => {
    const result = verdict('card', record.card, record);
    expect(result.outcome).toBe('PASS');
    expect(result.recorded).toEqual(record.card);
  });

  it('fails a listed component on a finding the record lacks', () => {
    const result = verdict('card', [...record.card, 'Card: shadcn writes, t0 does not: flex'], record);
    expect(result.outcome).toBe('FAIL');
    expect(result.failures).toEqual(['Card: shadcn writes, t0 does not: flex']);
  });

  it('fails a listed component that no longer fails, so the list can only shrink', () => {
    const result = verdict('card', [], record);
    expect(result.outcome).toBe('FAIL');
    expect(result.failures[0]).toContain('no longer happens. Delete the line');
  });

  it('prints through the verify step: RECORDED and PROVED lines are kept, a failure prints whole', () => {
    const out = 'RECORDED in verification/class-fidelity/recorded.ts, still to fix: Card: t0 writes, shadcn does not: h-8\nPASS: card differs exactly as recorded\nnoise';
    expect(checkVerdict({ code: 0, out }, K6_LINES, false).lines).toHaveLength(2);
    expect(checkVerdict({ code: 1, out: 'FAIL: card: 1 difference' }, K6_LINES, false).outcome).toBe('FAIL');
  });
});

describe('K6 on this repo', () => {
  const context = loadContext(ROOT);

  it('reads an oracle of 62 components with no class position left unread', () => {
    expect(Object.keys(context.classes.components)).toHaveLength(62);
    expect(context.classes.unread).toEqual([]);
  });

  // A folder that ports no shadcn name, such as segmented-control, has nothing to be compared with.
  // check.ts passes it with a line that says so.
  const compared = context.locals.map((local) => local.folder).filter((folder) => context.ported(folder).length > 0);

  it.each(compared)('%s matches shadcn, or fails exactly as recorded', (folder) => {
    expect(verdict(folder, checkFolder(folder, context).comparison.findings).failures).toEqual([]);
  });

  it('compares each of the 62 components with a folder, and leaves out no folder with the name of one', () => {
    const names = Object.keys(context.classes.components);
    expect(names.filter((name) => !compared.some((folder) => context.ported(folder).includes(name)))).toEqual([]);
    expect(context.locals.map((local) => local.folder).filter((folder) => names.includes(folder) && !compared.includes(folder))).toEqual([]);
  });

  it('records only components that exist', () => {
    for (const folder of Object.keys(RECORDED)) expect(context.locals.map((local) => local.folder)).toContain(folder);
  });

  // The seven one-line breaks of .audit/shadcn-port/reports/wave-1-verifier.md, finding 1. Each left
  // `pnpm verify <name>` at exit 0 before K6. Five of them changed what a `cn-*` name draws. A part
  // writes the name now, so here the break is the name, and scripts/gen-styles.test.ts makes the
  // five in the nova style file.
  const breaks: readonly { name: string; folder: string; find: string; replace: string; reports: string }[] = [
    { name: 'button: the lg size takes the name of another size', folder: 'button', find: "lg: 'cn-button-size-lg'", replace: "lg: 'cn-button-size-sm'", reports: 'buttonVariants size=lg: shadcn writes, t0 does not: cn-button-size-lg' },
    { name: 'button: the name of the base is removed', folder: 'button', find: "'cn-button group/button ", replace: "'group/button ", reports: 'buttonVariants base: shadcn writes, t0 does not: cn-button' },
    { name: 'badge: the name of the base is removed', folder: 'badge', find: "'cn-badge group/badge ", replace: "'group/badge ", reports: 'badgeVariants base: shadcn writes, t0 does not: cn-badge' },
    {
      name: 'dropdown-menu: the name is removed from the rows',
      folder: 'dropdown-menu',
      find: "'cn-dropdown-menu-item group/dropdown-menu-item relative'",
      replace: "'group/dropdown-menu-item relative'",
      reports: 'DropdownMenuItem: shadcn writes, t0 does not: cn-dropdown-menu-item',
    },
    {
      name: 'dropdown-menu: the disabled classes are removed from the checkbox and radio rows',
      folder: 'dropdown-menu',
      find: "const disabledClasses = 'data-disabled:pointer-events-none data-disabled:opacity-50';",
      replace: "const disabledClasses = '';",
      reports: 'DropdownMenuCheckboxItem: shadcn writes, t0 does not: data-disabled:opacity-50 data-disabled:pointer-events-none',
    },
    {
      name: "accordion: the trigger's name is removed",
      folder: 'accordion',
      find: "'cn-accordion-trigger group/accordion-trigger ",
      replace: "'group/accordion-trigger ",
      reports: 'AccordionTrigger: shadcn writes, t0 does not: cn-accordion-trigger',
    },
    {
      name: 'select: disabled:cursor-not-allowed disabled:opacity-50 are removed from the trigger',
      folder: 'select',
      find: 'outline-none disabled:cursor-not-allowed disabled:opacity-50 *:data-[slot=select-value]:line-clamp-1',
      replace: 'outline-none *:data-[slot=select-value]:line-clamp-1',
      reports: 'SelectTrigger: shadcn writes, t0 does not: data-disabled:cursor-not-allowed data-disabled:opacity-50',
    },
  ];

  it.each(breaks)('fails on $name', ({ folder, find, replace, reports }) => {
    const path = `projects/registry/src/ui/${folder}/${folder}.ts`;
    const text = disk(path)!;
    expect(text.split(find).length - 1, `"${find}" must occur once in ${path}`).toBe(1);
    const broken = checkFolder(folder, context, (file) => (file === path ? text.replace(find, () => replace) : disk(file)));
    const result = verdict(folder, broken.comparison.findings);
    expect(result.outcome).toBe('FAIL');
    expect(result.failures).toContain(reports);
  });

  // .audit/shadcn-port/reports/wave-2-verifier.md, finding 1: `EXTRA` (`p-12 rounded-none gap-9`)
  // in a file under src/lib, imported into table.ts and passed to cn() in TableRow, left
  // `pnpm verify table` at exit 0. The other three reach the same tokens another way.
  // K6 reads the components as they are written, with shadcn's `cn-*` names.
  const { withImport, withInputChanged, withRowMoved } = breaksIn(SOURCE_UI_DIR);

  it.each(IMPORT_BREAKS)('fails on $name', (entry) => {
    const broken = checkFolder('table', context, withImport(entry, 'p-12 rounded-none gap-9', disk));
    const result = verdict('table', broken.comparison.findings);
    expect(result.outcome).toBe('FAIL');
    expect(result.failures).toEqual(['TableRow: t0 writes, shadcn does not: gap-9 p-12 rounded-none']);
    expect(broken.tokens.filter((token) => token.file === LIB).map((token) => token.token)).toEqual(['p-12', 'rounded-none', 'gap-9']);
  });

  it('compares a part the same when its whole class list moves to another file, and fails on a change there', () => {
    const before = checkFolder('table', context);
    const moved = checkFolder('table', context, withRowMoved(disk));
    expect(moved.comparison.findings).toEqual(before.comparison.findings);
    expect(moved.comparison.segments).toEqual(before.comparison.segments);
    expect(moved.tokens.filter((token) => token.file === LIB).map((token) => token.token)).toEqual(['cn-table-row', 'duration-motion-effects', 'ease-motion-effects', 'has-aria-expanded:bg-muted/50']);

    const changed = checkFolder('table', context, withRowMoved(disk, (list) => list.replace('cn-table-row ', 'cn-table-cell ')));
    expect(verdict('table', changed.comparison.findings).failures).toEqual(['TableRow: shadcn writes, t0 does not: cn-table-row', 'TableRow: t0 writes, shadcn does not: cn-table-cell']);
    const dropped = checkFolder('table', context, withRowMoved(disk, (list) => list.replace('cn-table-row ', '')));
    expect(verdict('table', dropped.comparison.findings).failures).toEqual(['TableRow: shadcn writes, t0 does not: cn-table-row']);
  });

  it('fails input-group on a change of the class list it imports from input', () => {
    const changed = checkFolder('input-group', context, withInputChanged(disk, 'cn-input w-full min-w-0', 'cn-input w-fit min-w-0'));
    const result = verdict('input-group', changed.comparison.findings);
    expect(result.outcome).toBe('FAIL');
    // The row that records the classes of `Input` no longer says exactly what differs.
    expect(result.failures[0]).toContain('accounts for nothing in InputGroupInput');
    expect(result.failures[1]).toMatch(/^InputGroupInput: t0 writes, shadcn does not: cn-input .* w-fit$/);
  });

  it('gives a part nothing for a call of a cva function that K6 compares on its own, and every token of one it does not', () => {
    const tokensOf = (part: string, read = disk) =>
      checkFolder('input-group', context, read).comparison.segments.find((segment) => segment.part === part)!.t0;
    // InputGroupButton calls buttonVariants of button, a folder K6 compares with shadcn's button.
    expect(tokensOf('InputGroupButton')).toEqual([]);
    // The same call of a cva function in src/lib, which K6 reads nowhere else.
    const path = 'projects/registry/src/ui/input-group/input-group.ts';
    const moved = disk(path)!.replace("import { buttonVariants, type ButtonVariant } from '@/components/ui/button/button';", "import { type ButtonVariant } from '@/components/ui/button/button';\nimport { buttonVariants } from '@/lib/hidden';");
    expect(moved).not.toBe(disk(path));
    const hidden = `export const buttonVariants = cva('p-12', { variants: { size: { default: 'gap-9' } } });`;
    const read = (file: string) => (file === path ? moved : file === 'projects/registry/src/lib/hidden.ts' ? hidden : disk(file));
    expect(tokensOf('InputGroupButton', read)).toEqual(['p-12', 'gap-9']);
  });
});
