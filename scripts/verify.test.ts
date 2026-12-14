import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import type { ShadcnComponent } from './gen-shadcn-map';
import {
  K1_LINES,
  K1_STALE,
  backticked,
  checkVerdict,
  cover,
  coverLine,
  folderFor,
  judge,
  judgeK5,
  missingEntry,
  notRun,
  portedBy,
  readLocals,
  readMap,
  readReport,
  type LocalComponent,
  type Reported,
} from './verify';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const local = (folder: string, exports: string[], names: LocalComponent['names'] = [], variants: LocalComponent['variants'] = {}): LocalComponent => ({
  folder,
  exports,
  names,
  variants,
});
const shadcn = (exports: string[], variants: ShadcnComponent['variants'] = {}): ShadcnComponent => ({ exports, variants, rules: ['K2', 'K3'] });

describe('part coverage', () => {
  it('reads the names a text puts in backticks', () => {
    expect(backticked('`TabsTrigger`, `TabsContent` and plain words')).toEqual(['TabsTrigger', 'TabsContent']);
  });

  it('covers an export by a local export of the same name', () => {
    const coverage = cover('card', shadcn(['Card', 'CardTitle']), local('card', ['Card', 'CardTitle', 'CardExtra']));
    expect(coverage.same).toEqual(['Card', 'CardTitle']);
    expect(coverage.missing).toEqual([]);
  });

  it('fails an export with no local part, no mapping and no reason, and says where to record one', () => {
    const coverage = cover('card', shadcn(['Card', 'CardAction']), local('card', ['Card']));
    expect(coverage.missing).toEqual(['CardAction']);
    expect(coverLine(coverage)).toContain('NOT COVERED: CardAction');
    expect(coverLine(coverage)).toContain('card.meta.json');
  });

  it('covers a renamed part through a shadcnNames row that pairs the names', () => {
    const tabs = local('tabs', ['Tabs', 'TabsTab', 'TabsPanel'], [{ shadcn: '`TabsTrigger`, `TabsContent`', t0: '`t0TabsTab`, `t0TabsPanel`' }]);
    const coverage = cover('tabs', shadcn(['Tabs', 'TabsTrigger', 'TabsContent']), tabs);
    expect(coverage.mapped).toEqual(['TabsTrigger -> TabsTab', 'TabsContent -> TabsPanel']);
    expect(coverage.missing).toEqual([]);
  });

  it('covers a part with no local stand-in when a row names it: that is a recorded reason', () => {
    const accordion = local('accordion', ['Accordion'], [{ shadcn: '`AccordionContent`', t0: '`t0AccordionPanel`. Goes inside `t0AccordionHeader`' }]);
    const coverage = cover('accordion', shadcn(['Accordion', 'AccordionContent']), accordion);
    expect(coverage.explained).toEqual(['AccordionContent']);
    expect(coverage.missing).toEqual([]);
  });

  it('maps by prefix, so one row renames a whole family, and still fails a part the family lacks', () => {
    const menu = local('menu', ['Menu', 'MenuItem', 'MenuSub'], [{ shadcn: '`dropdown-menu`, `DropdownMenu`', t0: '`menu`, `t0Menu`' }]);
    const coverage = cover('dropdown-menu', shadcn(['DropdownMenu', 'DropdownMenuItem', 'DropdownMenuSub', 'DropdownMenuPortal']), menu);
    expect(coverage.mapped).toEqual(['DropdownMenu -> Menu', 'DropdownMenuItem -> MenuItem', 'DropdownMenuSub -> MenuSub']);
    expect(coverage.missing).toEqual(['DropdownMenuPortal']);
  });

  it('covers each variant value by the local cva, and fails a value the local cva lacks', () => {
    const button = local('button', ['buttonVariants'], [], { buttonVariants: { variant: ['default', 'ghost'] } });
    const coverage = cover('button', shadcn(['buttonVariants'], { buttonVariants: { variant: ['default', 'ghost', 'link'] } }), button);
    expect(coverage.same).toEqual(['buttonVariants', 'buttonVariants variant=default', 'buttonVariants variant=ghost']);
    expect(coverage.missing).toEqual(['buttonVariants variant=link']);
  });

  it('lets a row explain a variant value that is left out', () => {
    const button = local('button', ['buttonVariants'], [{ shadcn: '`variant=link`', t0: 'Use a plain link' }], { buttonVariants: { variant: ['default'] } });
    const coverage = cover('button', shadcn(['buttonVariants'], { buttonVariants: { variant: ['default', 'link'] } }), button);
    expect(coverage.explained).toEqual(['buttonVariants variant=link']);
    expect(coverage.missing).toEqual([]);
  });

  it('finds the folder of a shadcn name by the folder name first, then by a shadcnNames row', () => {
    const locals = [local('button', ['Button']), local('menu', ['Menu'], [{ shadcn: '`dropdown-menu`, `DropdownMenu`', t0: '`menu`, `t0Menu`' }])];
    expect(folderFor('button', locals)).toBe('button');
    expect(folderFor('dropdown-menu', locals)).toBe('menu');
    expect(folderFor('carousel', locals)).toBeUndefined();
    // Once a later unit renames the folder, the folder name wins and the row can go.
    expect(folderFor('dropdown-menu', [...locals, local('dropdown-menu', ['DropdownMenu'])])).toBe('dropdown-menu');
  });

  it('refuses two folders that claim one shadcn name', () => {
    const row = [{ shadcn: '`dropdown-menu`', t0: '`menu`' }];
    expect(() => folderFor('dropdown-menu', [local('menu', [], row), local('menu-two', [], row)])).toThrow(/claimed by/);
  });
});

describe('part coverage of this repo', () => {
  const map = readMap(ROOT);
  const locals = readLocals(ROOT);

  it('holds 62 shadcn names', () => {
    expect(Object.keys(map.components)).toHaveLength(62);
  });

  it('covers every part of button and dialog', () => {
    for (const name of ['button', 'dialog']) {
      const coverage = cover(name, map.components[name]!, locals.find((entry) => entry.folder === name)!);
      expect(coverage.missing, name).toEqual([]);
    }
  });

  it('fails dialog when the row that explains DialogOverlay is gone', () => {
    const dialog = locals.find((entry) => entry.folder === 'dialog')!;
    expect(cover('dialog', map.components['dialog']!, { ...dialog, names: [] }).missing).toEqual(['DialogOverlay']);
  });

  it('resolves every shadcn name to at most one folder', () => {
    for (const name of Object.keys(map.components)) expect(() => folderFor(name, locals)).not.toThrow();
  });

  // Operator ruling: until a later unit renames the folder, `menu` ports `dropdown-menu`, and the
  // pair is resolved by menu.meta.json, not by a special case here. Whichever folder holds the
  // port, every part of dropdown-menu is covered.
  it('resolves dropdown-menu to its port through data, and covers every part', () => {
    const folder = folderFor('dropdown-menu', locals);
    expect(folder).toBeDefined();
    expect(portedBy(folder!, map, locals)).toContain('dropdown-menu');
    expect(cover('dropdown-menu', map.components['dropdown-menu']!, locals.find((entry) => entry.folder === folder)!).missing).toEqual([]);
  });
});

describe('rule kinds', () => {
  const test = (title: string, rule?: Reported['rule'], status = 'passed'): Reported => ({ file: 'x.verify.spec.ts', title, status, failure: '', rule });
  const k3 = test('K3: holds', { kind: 'K3', proof: false, summary: 'K3 x: 4 combinations. Bound: none.' });
  const k4 = test('K4: holds', { kind: 'K4', proof: false, summary: 'K4 x: 8 states.' });
  const proof3 = test('catches a broken input', { kind: 'K3', proof: true, summary: 'caught: a' });
  const proof4 = test('catches a broken close', { kind: 'K4', proof: true, summary: 'caught: b' });

  it('passes a component that carries each required kind, and prints each scope line', () => {
    expect(judge([k3, k4], ['K1', 'K2', 'K3', 'K4'], false)).toEqual({ lines: [k3.rule!.summary, k4.rule!.summary], problems: [] });
  });

  it('fails a component that lacks a required kind', () => {
    expect(judge([k3], ['K3', 'K4'], false).problems).toEqual([expect.stringContaining('no K4 rule')]);
  });

  it('does not count a rule whose test failed', () => {
    expect(judge([{ ...k3, status: 'failed' }], ['K3'], false).problems).toEqual([expect.stringContaining('no K3 rule')]);
  });

  it('with --prove, fails a kind that has a rule and no fail proof', () => {
    expect(judge([k3, k4, proof3], ['K3', 'K4'], true).problems).toEqual([expect.stringContaining('no K4 fail proof')]);
    expect(judge([k3, k4, proof3, proof4], ['K3', 'K4'], true).problems).toEqual([]);
    // K4 is not required here, but the rule is present, so it must be proven too.
    expect(judge([k3, k4, proof3], ['K3'], true).problems).toEqual([expect.stringContaining('no K4 fail proof')]);
  });

  it('refuses a test named as a proof that never called catches()', () => {
    expect(judge([k3, test('catches a broken thing')], ['K3'], true).problems).toEqual([
      expect.stringContaining('does not end in catches()'),
      expect.stringContaining('no K3 fail proof'),
    ]);
  });

  it('refuses a proof under a title --prove cannot find', () => {
    const hidden = test('breaks the input', { kind: 'K3', proof: true, summary: 'caught: a' });
    expect(judge([k3, hidden], ['K3'], true).problems).toEqual([
      expect.stringContaining('Start its title with "catches a broken"'),
      expect.stringContaining('no K3 fail proof'),
    ]);
  });

  it('reads rule meta from a vitest JSON report, and reports a file that did not load', () => {
    const report = {
      testResults: [
        { name: '/a.spec.ts', assertionResults: [{ title: 'K3: holds', status: 'passed', meta: { t0: k3.rule } }, { title: 'plain', status: 'failed', failureMessages: ['boom'] }] },
        { name: '/b.spec.ts', message: 'SyntaxError', assertionResults: [] },
      ],
    };
    expect(readReport(JSON.stringify(report))).toEqual([
      { file: '/a.spec.ts', title: 'K3: holds', status: 'passed', failure: '', rule: k3.rule },
      { file: '/a.spec.ts', title: 'plain', status: 'failed', failure: 'boom', rule: undefined },
      { file: '/b.spec.ts', title: '(the file did not load)', status: 'failed', failure: 'SyntaxError' },
    ]);
  });
});

describe('K1 step', () => {
  const head = 'text-contrast (tooltip only): 4 text-on-surface pairs, 504 measurements over 126 palettes in light and dark.';
  const last = 'PASS: every pair reaches 4.5:1.';
  const stale = [
    'SOURCES CHANGED since these models were last confirmed (2):',
    '  verification/text-contrast/model/tooltip.ts: now 9d365ea91c13, confirmed d3389cf5870b at 1ac6e12',
    '  ENGINE_CONFIRMED in verification/text-contrast/model.ts: now aaaa, confirmed bbbb at 1ac6e12',
  ];
  const run = (lines: string[]) => checkVerdict({ code: 0, out: lines.join('\n') }, K1_LINES, false, K1_STALE);

  it('shows each model whose sources changed since it was confirmed, and still passes', () => {
    const verdict = run([head, 'Covered sources fingerprint: 9d365ea91c13', ...stale, '', '  an indented line of a later section', last]);
    // The verify-text-contrast skill: the line is about sync and does not change the exit code.
    expect(verdict.outcome).toBe('PASS');
    expect(verdict.lines).toEqual([head, ...stale, K1_STALE.note]);
  });

  it('prints no note when every model matches its sources', () => {
    const fresh = 'Every covered source matches the fingerprint its model was confirmed against.';
    expect(run([head, fresh, '', 'UNCHANGED: nothing below 4.5:1.'])).toEqual({ outcome: 'PASS', lines: [head, fresh, 'UNCHANGED: nothing below 4.5:1.'] });
  });

  it('keeps the lines of every style of a run in all of them, and what each says in the same words once', () => {
    const fresh = 'Every covered source matches the fingerprint its model was confirmed against.';
    const of = (style: string) => [`---- style ${style} ----`, `text-contrast, style ${style} (tooltip only): 4 text-on-surface pairs.`, fresh, `PASS: every pair reaches 4.5:1 in ${style}.`];
    const all = 'ALL STYLES: 2 of 2 ended with exit 0.';
    expect(run([...of('nova'), ...of('rhea'), '', all]).lines).toEqual([of('nova')[1], fresh, of('rhea')[1], all]);
  });

  it('counts the breaks of every style as the proof of a rule that runs in all of them', () => {
    const none = checkVerdict({ code: 0, out: 'PROVED 0/0 in vega: a break of the style file\nPROVED 0/0 in nova' }, K1_LINES, true);
    expect(none.outcome).toBe('FAIL');
    const some = checkVerdict({ code: 0, out: 'PROVED 0/0 in vega: a break of the style file\nPROVED 2/2 in nova' }, K1_LINES, true);
    expect(some.outcome).toBe('PASS');
  });

  it('keeps the changed sources in a failure too, since a failed check prints its whole tail', () => {
    const verdict = checkVerdict({ code: 1, out: [head, ...stale, 'NEW: 1 pair below 4.5:1'].join('\n') }, K1_LINES, false, K1_STALE);
    expect(verdict.outcome).toBe('FAIL');
    expect(verdict.lines).toEqual(expect.arrayContaining(stale));
  });
});

describe('K5', () => {
  const rule = (failures: string[], parts: { attribute: string; kind: string | null }[]): Reported => ({
    file: '/agent-ready.spec.ts',
    title: 'switch is agent-ready in its demo and its lab',
    status: 'passed',
    failure: '',
    rule: { kind: 'K5', proof: false, summary: 'K5 switch: 1 entry.', failures, parts },
  });
  const proof = (status: string): Reported => ({
    file: '/agent-ready.spec.ts',
    title: 'catches a broken page: a plain button',
    status,
    failure: '',
    rule: status === 'passed' ? { kind: 'K5', proof: true, summary: 'caught a plain button' } : undefined,
  });
  const part = { attribute: 't0switch', kind: 'switch' };

  it('asks an interactive component for a part of its own behind an entry of the bridge', () => {
    expect(missingEntry('switch', ['t0Switch'], [part])).toBeUndefined();
    expect(missingEntry('switch', ['t0Switch'], [{ attribute: 't0switch', kind: null }])).toContain('the demo and the lab render t0switch with no entry behind them');
    expect(missingEntry('switch', ['t0Switch'], [{ attribute: 't0button', kind: 'button' }])).toContain('the demo and the lab render none of them as a ui-sdk part');
  });

  it('passes a component with no ui-sdk output without an entry of its own', () => {
    expect(judgeK5('switch', [rule([], [])], false, [], false).outcome).toBe('PASS');
    expect(judgeK5('switch', [rule([], [])], true, ['t0Switch'], false).outcome).toBe('FAIL');
  });

  it('prints a recorded failure and passes, since the spec fails on any other', () => {
    const judgement = judgeK5('switch', [rule(['lab: 1 switch entry has no name.'], [part])], true, ['t0Switch'], false);
    expect(judgement.outcome).toBe('PASS');
    expect(judgement.lines).toContainEqual(expect.stringMatching(/^RECORDED in .*still to fix: lab: 1 switch entry has no name\.$/));
  });

  it('is out of step when the rule did not run', () => {
    expect(judgeK5('switch', [], true, ['t0Switch'], false).outcome).toBe('OUT OF STEP');
  });

  it('with --prove, counts each fail proof and the entry check on an empty demo and lab', () => {
    const proved = judgeK5('switch', [rule([], [part]), proof('passed')], true, ['t0Switch'], true);
    expect(proved.outcome).toBe('PASS');
    expect(proved.lines.at(-1)).toBe('PROVED 2/2: K5 failed on each broken page.');
    expect(judgeK5('switch', [rule([], [part])], false, [], true).outcome).toBe('FAIL');
  });
});

describe('verify --paths', () => {
  it('names each file that was asked for and did not run', () => {
    const ran: Reported = { file: '/repo/projects/registry/src/lib/utils.spec.ts', title: 'joins', status: 'passed', failure: '' };
    const files = ['projects/registry/src/lib/utils.spec.ts', 'projects/registry/styles/ui-sdk-nova/ui/kbd/kbd.spec.ts'];
    expect(notRun(files, [ran], '/repo')).toEqual(['projects/registry/styles/ui-sdk-nova/ui/kbd/kbd.spec.ts']);
    expect(notRun(files.slice(0, 1), [ran], '/repo')).toEqual([]);
  });
});
