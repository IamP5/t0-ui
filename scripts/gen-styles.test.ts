import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { CLASSES_PATH, type ShadcnClasses } from './gen-shadcn-classes';
import { readPatches, t0Style, type StyleReport } from './gen-styles';
import { REPORT_PATH, STYLES, createStyleMap, housedRule, patched, styleCssPath, type Patch, type Unapplied } from './styles';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const text = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const sorted = (tokens: readonly string[]) => [...tokens].sort().join(' ');

const patch = (name: string, remove: string[], add: string[]): Patch => ({ name, remove, add, why: 'A reason.' });

describe('patched', () => {
  it('puts the added tokens where the first removed one was', () => {
    expect(patched('cn-a', ['flex', 'text-primary', 'p-2'], [patch('cn-a', ['text-primary'], ['text-foreground'])], [])).toEqual(['flex', 'text-foreground', 'p-2']);
  });

  it('removes each token the rule has when it adds none', () => {
    const missed: Unapplied[] = [];
    expect(patched('cn-a', ['flex', 'p-2'], [patch('cn-a', ['p-2', 'm-2'], [])], missed)).toEqual(['flex']);
    expect(missed).toEqual([]);
  });

  it('leaves the rule alone and says why when a replacement lacks a token it removes', () => {
    const missed: Unapplied[] = [];
    expect(patched('cn-a', ['flex', 'p-2'], [patch('cn-a', ['p-2', 'm-2'], ['p-3'])], missed)).toEqual(['flex', 'p-2']);
    expect(missed.map((entry) => entry.because)).toEqual(['the rule has no m-2']);
  });

  it('says so when a removal finds none of its tokens', () => {
    const missed: Unapplied[] = [];
    expect(patched('cn-a', ['flex'], [patch('cn-a', ['p-2'], [])], missed)).toEqual(['flex']);
    expect(missed).toHaveLength(1);
  });

  it('passes over the patch of another name', () => {
    expect(patched('cn-a', ['flex'], [patch('cn-b', ['flex'], [])], [])).toEqual(['flex']);
  });
});

describe('t0Style', () => {
  const css = `@layer components {
  .cn-a {
    @apply disabled:opacity-50 pl-2 text-primary;
  }
  .cn-a-aria {
    @apply flex;
  }
  .cn-gone {
    @apply p-2;
  }
  .cn-menu-item-ui-sdk {
    @apply data-horizontal:flex;
  }
}
`;
  const written = t0Style(css, [patch('cn-a', ['text-primary'], ['text-foreground']), patch('cn-gone', ['p-2'], []), patch('cn-none', ['flex'], []), patch('cn-a', ['m-9'], ['m-8'])], 'a file');

  it('applies the house table and the patches to every @apply list', () => {
    expect(createStyleMap(written.css).get('cn-a')).toEqual(['data-disabled:opacity-50', 'ps-2', 'text-foreground']);
  });

  it('leaves the -aria rules out and keeps the -ui-sdk ones', () => {
    expect(written.css).not.toContain('cn-a-aria');
    expect(written.aria).toBe(1);
    expect(createStyleMap(written.css).has('cn-menu-item-ui-sdk')).toBe(true);
  });

  it('drops a rule that lost every token, and still counts its name as one shadcn has a rule for', () => {
    expect(written.css).not.toContain('cn-gone');
    expect(written.ruled).toContain('cn-gone');
    expect(written.names).toBe(2);
  });

  it('reports each patch that changed nothing', () => {
    expect(written.applied).toBe(2);
    expect(written.unapplied.map((entry) => `${entry.name}: ${entry.because}`)).toEqual(['cn-none: the style has no rule of this name', 'cn-a: the rule has no m-9']);
  });

  it('refuses a rule that names two cn-* classes', () => {
    expect(() => t0Style('.cn-a, .cn-b { @apply flex; }', [], 'a file')).toThrow(/names 2 cn-\* classes/);
  });
});

// The committed files. The generator needs a clone of shadcn-ui/ui, which a test does not have,
// so these hold the files to everything that is in the repo.
describe('the committed style files', () => {
  const patches = readPatches(ROOT);
  const report = JSON.parse(text(REPORT_PATH)) as StyleReport;
  const maps = Object.fromEntries(STYLES.map((style) => [style, createStyleMap(text(styleCssPath(style)))]));
  const added = new Set(patches.flatMap((entry) => entry.add));

  it('have no -aria name', () => {
    for (const style of STYLES) expect([...maps[style]!.keys()].filter((name) => name.endsWith('-aria'))).toEqual([]);
  });

  it('hold only tokens the house table leaves as they are, and tokens a patch adds', () => {
    for (const style of STYLES)
      for (const [name, tokens] of maps[style]!) {
        const own = tokens.filter((token) => !added.has(token));
        expect(sorted(housedRule(own)), `${style} ${name}`).toBe(sorted([...new Set(own)]));
      }
  });

  it('have every patch the report does not list for the style, and none it lists', () => {
    for (const style of STYLES) {
      const skipped = report.styles[style].patchesNotApplied;
      const isSkipped = (entry: Patch) => skipped.some((other) => other.name === entry.name && sorted(other.remove) === sorted(entry.remove) && sorted(other.add) === sorted(entry.add));
      expect(report.styles[style].patchesApplied + skipped.length, style).toBe(patches.length);
      for (const entry of patches) {
        const rule = maps[style]!.get(entry.name) ?? [];
        // A token one patch removes may be one another patch of the same name adds.
        const others = new Set(patches.filter((other) => other !== entry && other.name === entry.name).flatMap((other) => other.add));
        if (isSkipped(entry)) continue;
        expect(entry.add.filter((token) => !rule.includes(token)), `${style} ${entry.name} lacks tokens its patch adds`).toEqual([]);
        expect(entry.remove.filter((token) => rule.includes(token) && !others.has(token) && !entry.add.includes(token)), `${style} ${entry.name} has tokens its patch removes`).toEqual([]);
      }
    }
  });

  it('apply every patch to nova, the style the patches are written against', () => {
    expect(report.styles.nova.patchesNotApplied).toEqual([]);
  });

  it('list in `ruled` every name a file has a rule for', () => {
    const ruled = new Set(report.ruled);
    for (const style of STYLES) expect([...maps[style]!.keys()].filter((name) => !ruled.has(name)), style).toEqual([]);
  });

  // K6 compares each part's names with shadcn's names, so it no longer reads what a name draws.
  // This holds the nova file to the nova rules of K6's oracle: each is the oracle's rule after the
  // house table and the patches, and nothing else. A rule in DRIFT differs because shadcn changed
  // it between the commit of the oracle and the commit of the style files.
  describe('nova, against the rules of shadcn-classes.json', () => {
    const oracle = (JSON.parse(text(CLASSES_PATH)) as ShadcnClasses).rules;
    /**
     * shadcn added `[&:not(:has([popover]_…))]` to ten tokens of an input group after the oracle
     * was written. The patches of this name are written against the newer file, so none of them
     * finds its token in the oracle's rule, and they give the rule t0 had before the style
     * files, which scripts/style-invariant.test.ts holds.
     */
    const DRIFT = ['cn-input-group'];
    const missed: Unapplied[] = [];
    /** The names whose rule in a nova file is not the oracle's after the house table and the patches. */
    const differing = (css: string, unapplied: Unapplied[] = []) => {
      const nova = createStyleMap(css);
      return Object.entries(oracle)
        .filter(([name]) => !name.endsWith('-aria'))
        .filter(([name, rule]) => sorted(patched(name, housedRule(rule), patches, unapplied)) !== sorted(nova.get(name) ?? []))
        .map(([name]) => name);
    };
    const nova = text(styleCssPath('nova'));

    it('is the rule of the oracle after the house table and the patches', () => {
      expect(differing(nova, missed)).toEqual(DRIFT);
    });

    // Five of the seven one-line breaks of .audit/shadcn-port/reports/wave-1-verifier.md, finding 1,
    // which K6 caught in a component while a part wrote what a name draws. The other two are in
    // scripts/class-fidelity.test.ts.
    it.each([
      { name: 'button: the lg height h-9 becomes h-8', rule: 'cn-button-size-lg', find: 'h-9 gap-1.5', replace: 'h-8 gap-1.5' },
      { name: 'button: a focus-visible ring token is removed', rule: 'cn-button', find: ' font-medium focus-visible:ring-3 aria-invalid:ring-3', replace: ' font-medium aria-invalid:ring-3' },
      { name: 'badge: the height h-5 becomes h-8', rule: 'cn-badge', find: '@apply h-5 gap-1 rounded-4xl', replace: '@apply h-8 gap-1 rounded-4xl' },
      { name: 'dropdown-menu: focus:bg-accent focus:text-accent-foreground are removed from the rows', rule: 'cn-dropdown-menu-item', find: '@apply focus:bg-accent focus:text-accent-foreground data-[variant=destructive]:text-destructive', replace: '@apply data-[variant=destructive]:text-destructive' },
      { name: "accordion: the trigger's focus ring is removed", rule: 'cn-accordion-trigger', find: '@apply focus-visible:ring-ring/50 focus-visible:border-ring focus-visible:after:border-ring ', replace: '@apply ' },
    ])('fails on $name', ({ rule, find, replace }) => {
      const at = nova.indexOf(`.${rule} {`);
      const end = nova.indexOf('}', at);
      const body = nova.slice(at, end);
      expect(body.split(find).length - 1, `"${find}" must occur once in the rule of ${rule}`).toBe(1);
      expect(differing(nova.slice(0, at) + body.replace(find, () => replace) + nova.slice(end))).toEqual([rule, ...DRIFT].sort((a, b) => Object.keys(oracle).indexOf(a) - Object.keys(oracle).indexOf(b)));
    });

    it('has no patch that changes nothing in the oracle, but for the rules that drifted', () => {
      expect([...new Set(missed.map((entry) => entry.name))]).toEqual(DRIFT);
    });
  });
});
