import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { variantsOf } from '../verification/class-fidelity/house';
import { STYLE_ORDER } from '../packages/theme/src/theme/preset';
import { CLASSES_PATH, type ShadcnClasses } from './gen-shadcn-classes';
import { readPatches, styleEntry, t0Style, type StyleReport } from './gen-styles';
import { LITERAL_TIMING, UNSET_STATE, shadcnPart } from './style-additions';
import { appliesIn, applyPatch, invalid, isStructural, namesOf, patched, utilityWrites, type Patch, type Unapplied } from './style-patches';
import { REPORT_PATH, SHADCN_STYLES, STYLES, createStyleMap, housedRule, styleCssPath } from './styles';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const text = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const sorted = (tokens: readonly string[]) => [...tokens].sort().join(' ');
const why = 'A reason.';

describe('applyPatch', () => {
  describe('variant', () => {
    const rename: Patch = { kind: 'variant', name: 'cn-a', from: 'data-[active=true]', to: 'data-active', why };

    it('writes the variant as another on every token that has it, whatever the utility', () => {
      expect(applyPatch(['flex', 'data-[active=true]:ring-3', 'dark:data-[active=true]:aria-invalid:ring-1'], rename)).toEqual({
        tokens: ['flex', 'data-active:ring-3', 'dark:data-active:aria-invalid:ring-1'],
        result: 'applied',
      });
    });

    it('matches a whole variant, not a piece of one', () => {
      expect(applyPatch(['group-data-[active=true]/x:flex', 'data-[active=true]/y:flex'], rename).result).toBe('nothing');
    });

    it('says so when the rule has nothing to rewrite, and that is no failure', () => {
      expect(applyPatch(['flex', 'aria-pressed:bg-muted'], rename)).toEqual({ tokens: ['flex', 'aria-pressed:bg-muted'], result: 'nothing' });
    });

    it('rewrites a run of variants, takes a variant off, and drops a token', () => {
      const run: Patch = { kind: 'variant', name: 'cn-a', from: 'has-[x]:[&:not(y)]', to: 'has-[z]', why };
      expect(applyPatch(['dark:has-[x]:[&:not(y)]:ring-3', 'has-[x]:flex'], run).tokens).toEqual(['dark:has-[z]:ring-3', 'has-[x]:flex']);
      const off: Patch = { kind: 'variant', name: 'cn-a', from: '[&:not(y)]', to: '', why };
      expect(applyPatch(['has-disabled:[&:not(y)]:opacity-50'], off).tokens).toEqual(['has-disabled:opacity-50']);
      const drop: Patch = { kind: 'variant', name: 'cn-a', from: 'data-popup-open', to: null, why };
      expect(applyPatch(['data-open:bg-muted', 'data-popup-open:bg-muted', 'data-popup-open:hover:bg-muted'], drop).tokens).toEqual(['data-open:bg-muted']);
    });

    it('tries each of several variants, and keeps one of two tokens that became equal', () => {
      const either: Patch = { kind: 'variant', name: 'cn-a', from: ['data-active', 'data-[active=true]'], to: 'data-current', why };
      expect(applyPatch(['data-active:flex', 'data-[active=true]:flex', 'data-[active=true]:grid'], either).tokens).toEqual(['data-current:flex', 'data-current:grid']);
    });
  });

  it('selector: writes a piece of a variant as another, and leaves the utility alone', () => {
    const patch: Patch = { kind: 'selector', name: 'cn-a', from: ':not([popover])', to: ':not([popover]):not([hidden])', why };
    expect(applyPatch(['[&>[data-slot]:not([popover]):not(:has(~[data-slot]:not([popover])))]:rounded-e-2xl!', 'flex'], patch).tokens).toEqual([
      '[&>[data-slot]:not([popover]):not([hidden]):not(:has(~[data-slot]:not([popover]):not([hidden])))]:rounded-e-2xl!',
      'flex',
    ]);
    expect(applyPatch(['flex'], patch).result).toBe('nothing');
  });

  it('utility: writes every utility the pattern matches as other tokens, under the same variants', () => {
    const patch: Patch = { kind: 'utility', name: 'cn-a', from: '^transition(-.+)?$', to: ['transition-colors', 'duration-motion-effects'], why };
    expect(applyPatch(['flex', 'dark:transition-[color,box-shadow]'], patch).tokens).toEqual(['flex', 'dark:transition-colors', 'dark:duration-motion-effects']);
    expect(applyPatch(['transition-all'], { ...patch, to: [] }).tokens).toEqual([]);
    // The token it would write is the one that is there.
    expect(applyPatch(['transition-colors'], { ...patch, to: ['transition-colors'] }).result).toBe('nothing');
    // `$&` is the utility that matched, so one patch holds whatever radius a style carries.
    const beside: Patch = { kind: 'utility', name: 'cn-a', from: '^rounded-.+$', to: ['$&', '[&~[data-slot=x]]:$&'], why };
    expect(applyPatch(['flex', 'rounded-xl', 'data-open:rounded-none'], beside).tokens).toEqual(['flex', 'rounded-xl', '[&~[data-slot=x]]:rounded-xl', 'data-open:rounded-none', 'data-open:[&~[data-slot=x]]:rounded-none']);
    expect(applyPatch(['flex'], beside).result).toBe('nothing');
  });

  describe('tokens and look', () => {
    const swap = (remove: string[], add: string[]): Patch => ({ kind: 'tokens', name: 'cn-a', remove, add, why });

    it('puts the added tokens where the first removed one was', () => {
      expect(applyPatch(['flex', 'text-primary', 'p-2'], swap(['text-primary'], ['text-foreground'])).tokens).toEqual(['flex', 'text-foreground', 'p-2']);
    });

    it('changes nothing and names what is not there when the rule lacks a token it removes', () => {
      expect(applyPatch(['flex', 'p-2'], swap(['p-2', 'm-2'], ['p-3']))).toEqual({ tokens: ['flex', 'p-2'], result: 'missing', lacks: ['m-2'] });
      expect(applyPatch(['flex', 'p-2'], swap(['p-2', 'm-2'], [])).result).toBe('missing');
    });
  });
});

describe('patched', () => {
  const patches: Patch[] = [
    { kind: 'variant', name: ['cn-a', 'cn-b'], from: 'data-[state=on]', to: 'data-pressed', why },
    { kind: 'look', name: 'cn-a', styles: ['nova'], remove: ['text-primary'], add: ['text-foreground'], why },
    { kind: 'tokens', name: 'cn-a', remove: ['m-9'], add: [], why },
  ];

  it('applies a structural patch in every style and a look patch only in the styles it names', () => {
    expect(patched('cn-a', ['data-[state=on]:flex', 'text-primary', 'm-9'], patches, 'nova')).toEqual(['data-pressed:flex', 'text-foreground']);
    expect(patched('cn-a', ['data-[state=on]:flex', 'text-primary', 'm-9'], patches, 'rhea')).toEqual(['data-pressed:flex', 'text-primary']);
    expect(patched('cn-b', ['data-[state=on]:flex', 'text-primary'], patches, 'nova')).toEqual(['data-pressed:flex', 'text-primary']);
  });

  it('lists exact tokens that are not there', () => {
    const missed: Unapplied[] = [];
    patched('cn-a', ['flex'], patches, 'rhea', missed);
    expect(missed.map((entry) => `${entry.patch} ${entry.kind} ${entry.name}: ${entry.because}`)).toEqual(['2 tokens cn-a: the rule has no m-9']);
  });
});

describe('invalid', () => {
  it.each([
    [{ kind: 'variant', name: 'cn-a', from: 'data-x', to: 'data-y', why }, undefined],
    [{ kind: 'variant', name: 'cn-a', from: 'data-x:', to: 'data-y', why }, /closing colon/],
    [{ kind: 'variant', name: 'a', from: 'data-x', to: null, why }, /cn-\* name/],
    [{ kind: 'utility', name: 'cn-a', from: 'transition', to: [], why }, /from \^ to \$/],
    [{ kind: 'utility', name: 'cn-a', from: '^rounded-.+$', to: ['$&:flex'], why }, /ends a token/],
    [{ kind: 'tokens', name: 'cn-a', remove: ['a'], add: [], styles: ['nova'], why }, /kind "look"/],
    [{ kind: 'look', name: 'cn-a', remove: ['a'], add: [], why }, /"styles" must name/],
    [{ kind: 'look', name: 'cn-a', styles: ['nova'], remove: ['a'], add: [], why: ' ' }, /"why"/],
    [{ name: 'cn-a', remove: ['a'], add: [], why }, /"kind"/],
  ])('%j', (patch, problem) => {
    if (problem === undefined) expect(invalid(patch, 'p')).toBeUndefined();
    else expect(invalid(patch, 'p')).toMatch(problem);
  });
});

describe('t0Style', () => {
  const css = `@layer components {
  .cn-a {
    @apply disabled:opacity-50 pl-2 text-primary data-[active=true]:ring-1;
  }
  .cn-a-aria {
    @apply flex;
  }
  .cn-gone {
    @apply p-2;
  }
  .cn-empty {
  }
  .cn-menu-item-ui-sdk {
    @apply data-horizontal:flex;
  }
}
`;
  const patches: Patch[] = [
    { kind: 'variant', name: ['cn-a', 'cn-none'], from: 'data-[active=true]', to: 'data-active', why },
    { kind: 'look', name: 'cn-a', styles: ['nova'], remove: ['text-primary'], add: ['text-foreground'], beside: ['ps-2'], why },
    { kind: 'tokens', name: 'cn-gone', remove: ['p-2'], add: [], why },
    { kind: 'tokens', name: 'cn-a', remove: ['m-9'], add: ['m-8'], why },
    { kind: 'variant', name: 'cn-menu-item-ui-sdk', from: 'data-popup-open', to: null, why },
  ];
  const nova = t0Style(css, patches, 'a file', 'nova');
  const rhea = t0Style(css, patches, 'a file', 'rhea');
  const ruled = new Set([...nova.ruled, 'cn-empty', 'cn-elsewhere']);

  it('applies the house table and the patches to every @apply list', () => {
    expect(createStyleMap(nova.css).get('cn-a')).toEqual(['data-disabled:opacity-50', 'ps-2', 'text-foreground', 'data-active:ring-1']);
  });

  it('applies a look patch only to a style it names', () => {
    expect(createStyleMap(rhea.css).get('cn-a')).toEqual(['data-disabled:opacity-50', 'ps-2', 'text-primary', 'data-active:ring-1']);
  });

  it('leaves the -aria rules out and keeps the -ui-sdk ones', () => {
    expect(nova.css).not.toContain('cn-a-aria');
    expect(nova.aria).toBe(1);
    expect(createStyleMap(nova.css).has('cn-menu-item-ui-sdk')).toBe(true);
  });

  it('drops a rule that lost every token, and still counts its name as one shadcn has a rule for', () => {
    expect(nova.css).not.toContain('cn-gone');
    expect(nova.ruled).toContain('cn-gone');
    expect(nova.names).toBe(2);
  });

  it('says per style what each patch did', () => {
    const entry = styleEntry('rhea', rhea, patches, ruled);
    expect(entry.patches).toEqual({ applied: 2, nothingToRewrite: 2, noRule: 0, otherStyle: 1 });
    expect(entry.notApplied.map((patch) => `${patch.patch} ${patch.name}: ${patch.because}`)).toEqual(['3 cn-a: the rule has no m-9']);
    expect(entry.unchanged).toEqual([
      { patch: 0, kind: 'variant', names: ['cn-none'], because: 'the style has no rule of this name' },
      { patch: 4, kind: 'variant', names: ['cn-menu-item-ui-sdk'], because: 'the rule has nothing the patch rewrites' },
    ]);
    expect(entry.lookNotApplied.map((patch) => [patch.patch, patch.name, patch.sameTokens])).toEqual([[1, 'cn-a', true]]);
    expect(entry.lookNotApplied[0]!.because).toMatch(/likely needed here too/);
  });

  it('says why a name another style draws has no rule', () => {
    expect(styleEntry('rhea', rhea, patches, ruled).noRule).toEqual([
      { name: 'cn-elsewhere', because: "shadcn's style-rhea.css has no rule of this name." },
      { name: 'cn-empty', because: "shadcn's style-rhea.css has the rule with no class in it." },
      { name: 'cn-gone', because: 'The patches take out every class of the rule shadcn has.' },
    ]);
  });

  it('refuses a rule that names two cn-* classes', () => {
    expect(() => t0Style('.cn-a, .cn-b { @apply flex; }', [], 'a file', 'nova')).toThrow(/names 2 cn-\* classes/);
  });
});

/** Whether a token of the rule of `name` is one a patch wrote, in a form the house table would rewrite. */
function written(patches: readonly Patch[], name: string, token: string): boolean {
  const pieces = variantsOf(token);
  const variants = pieces.slice(0, -1);
  return patches.some((patch) => {
    if (!namesOf(patch).includes(name)) return false;
    if (patch.kind === 'variant') return typeof patch.to === 'string' && patch.to !== '' && variantsOf(patch.to).every((piece) => variants.includes(piece));
    if (patch.kind === 'selector') return variants.some((piece) => piece.includes(patch.to));
    if (patch.kind === 'utility') return patch.to.some((entry) => variantsOf(entry).at(-1) === pieces.at(-1) || (entry.endsWith('$&') && new RegExp(patch.from).test(pieces.at(-1)!)));
    return patch.add.includes(token);
  });
}

/** What a rule still has of what a structural patch rewrites. Empty when the patch holds. */
function left(patch: Patch, rule: readonly string[], all: readonly Patch[], name: string): string[] {
  const others = new Set(all.filter((other) => other !== patch && namesOf(other).includes(name) && (other.kind === 'tokens' || other.kind === 'look')).flatMap((other) => (other as { add: readonly string[] }).add));
  if (patch.kind === 'tokens' || patch.kind === 'look') return patch.remove.filter((token) => rule.includes(token) && !others.has(token) && !patch.add.includes(token));
  return rule.filter((token) => {
    const pieces = variantsOf(token);
    const variants = pieces.slice(0, -1);
    if (patch.kind === 'variant') {
      // `data-disabled` to `disabled` leaves no `data-disabled:` behind. A variant the patch writes may hold the one it rewrites.
      const to = typeof patch.to === 'string' ? variantsOf(patch.to) : [];
      return (typeof patch.from === 'string' ? [patch.from] : patch.from).some((from) => {
        const run = variantsOf(from);
        return variants.some((_, at) => run.every((piece, offset) => variants[at + offset] === piece)) && !run.every((piece) => to.includes(piece));
      });
    }
    if (patch.kind === 'selector') return variants.some((piece) => piece.split(patch.to).join('').includes(patch.from));
    if (!new RegExp(patch.from).test(pieces.at(-1)!)) return false;
    // A patch that keeps the utility with `$&` holds when the rule has every token it writes beside it.
    if (patch.to.some((entry) => entry.endsWith('$&'))) {
      const prefixes = patch.to.map((entry) => variantsOf(entry).slice(0, -1)).filter((prefix) => prefix.length > 0);
      if (prefixes.some((prefix) => prefix.every((piece, at) => variants[variants.length - prefix.length + at] === piece))) return false;
      return utilityWrites(patch, pieces.at(-1)!).some((entry) => !rule.includes([...variants, entry].join(':')));
    }
    return !patch.to.includes(pieces.at(-1)!);
  });
}

/**
 * The kinds of class a token is that nobody has judged outside nova: each variant that reads a
 * state the Angular ui-sdk does not set in that form, and the family of a utility with a literal
 * timing or a tw-animate keyframe.
 */
function suspect(token: string): string[] {
  const pieces = variantsOf(token);
  const timing = LITERAL_TIMING.exec(pieces.at(-1)!)?.[0];
  return [...pieces.slice(0, -1).filter((piece) => UNSET_STATE.test(piece)), ...(timing ? [timing] : [])];
}

/** `<style> <name>: <token>` for each such class of a style that nova's rule of the same name has no like of. */
function unseen(maps: Readonly<Record<string, ReadonlyMap<string, readonly string[]>>>): string[] {
  const found: string[] = [];
  for (const [style, map] of Object.entries(maps))
    for (const [name, tokens] of map) {
      const nova = new Set((maps['nova']!.get(name) ?? []).flatMap(suspect));
      for (const token of tokens) if (suspect(token).some((kind) => !nova.has(kind))) found.push(`${style} ${name}: ${token}`);
    }
  return found;
}

// The committed files. The generator needs a clone of shadcn-ui/ui, which a test does not have,
// so these hold the files to everything that is in the repo.
describe('the committed style files', () => {
  const patches = readPatches(ROOT);
  const report = JSON.parse(text(REPORT_PATH)) as StyleReport;
  const maps = Object.fromEntries(STYLES.map((style) => [style, createStyleMap(text(styleCssPath(style)))]));

  it("are t0's own and then shadcn's, in the order of shadcn's style picker, and the report has shadcn's alone", () => {
    expect([...STYLES]).toEqual([...STYLE_ORDER]);
    expect(Object.keys(report.styles)).toEqual([...SHADCN_STYLES]);
  });

  it('have no -aria name', () => {
    for (const style of STYLES) expect([...maps[style]!.keys()].filter((name) => name.endsWith('-aria'))).toEqual([]);
  });

  it('hold only tokens the house table leaves as they are, and tokens a patch writes', () => {
    for (const style of STYLES)
      for (const [name, tokens] of maps[style]!) {
        const own = tokens.filter((token) => !written(patches, name, token));
        expect(sorted(housedRule(own)), `${style} ${name}`).toBe(sorted([...new Set(own)]));
      }
  });

  // The point of a structural patch: it says how a ui-sdk part differs from shadcn's, so it
  // holds in every style, whatever value the style carries.
  it.each(SHADCN_STYLES)('have every structural patch applied in %s', (style) => {
    expect(report.styles[style].notApplied).toEqual([]);
    for (const patch of patches.filter(isStructural))
      for (const name of namesOf(patch)) {
        const rule = maps[style]!.get(name);
        if (!rule) continue;
        expect(left(patch, rule, patches, name), `${style} ${name} still has what patches[${patches.indexOf(patch)}] rewrites`).toEqual([]);
        if (patch.kind === 'tokens') expect(patch.add.filter((token) => !rule.includes(token)), `${style} ${name} lacks tokens its patch adds`).toEqual([]);
      }
  });

  it('have every look patch in the styles it names, and list it for every other style with what that style has', () => {
    for (const style of SHADCN_STYLES) {
      const entry = report.styles[style];
      const listed = new Set(entry.lookNotApplied.map((skipped) => `${skipped.patch} ${skipped.name}`));
      patches.forEach((patch, index) => {
        if (patch.kind !== 'look') return;
        for (const name of namesOf(patch)) {
          const rule = maps[style]!.get(name) ?? [];
          if (appliesIn(patch, style)) {
            expect(listed.has(`${index} ${name}`), `${style} ${name}`).toBe(false);
            expect(left(patch, rule, patches, name), `${style} ${name} has tokens its look patch removes`).toEqual([]);
            expect(patch.add.filter((token) => !rule.includes(token)), `${style} ${name} lacks tokens its look patch adds`).toEqual([]);
          } else {
            expect(listed.has(`${index} ${name}`), `the report lists patches[${index}] for ${style} ${name}`).toBe(true);
            const skipped = entry.lookNotApplied.find((other) => other.patch === index && other.name === name)!;
            expect(skipped.because.trim(), `${style} ${name}`).not.toBe('');
            expect(skipped.sameTokens, `${style} ${name}`).toBe([...patch.remove, ...(patch.beside ?? [])].every((token) => rule.includes(token)));
          }
        }
      });
      // Nothing but a look patch of another style is left out of a style.
      expect(entry.lookNotApplied.filter((skipped) => patches[skipped.patch]!.kind !== 'look' || appliesIn(patches[skipped.patch]!, style))).toEqual([]);
      const { applied, nothingToRewrite, noRule, otherStyle } = entry.patches;
      expect(applied + nothingToRewrite + noRule + otherStyle, style).toBe(patches.length);
      expect(otherStyle, style).toBe(patches.filter((patch) => !appliesIn(patch, style)).length);
    }
  });

  it('have no structural patch that changes no style', () => {
    expect(report.patches).toEqual({ structural: patches.filter(isStructural).length, look: patches.filter((patch) => !isStructural(patch)).length });
    for (const style of SHADCN_STYLES) expect(report.styles[style].patches.applied, style).toBeGreaterThan(0);
  });

  // nova is the style every rule was checked in: K1, K6 and the parity shots read its tree. So a
  // class another style writes on a state ui-sdk does not set, or with a timing the motion
  // convention refuses, is a difference nobody has looked at, unless nova's rule of the same name
  // writes the same kind of class.
  it('write no state ui-sdk never sets and no literal timing that nova does not write under the same name', () => {
    expect(unseen(maps)).toEqual([]);
  });

  it('would name such a class', () => {
    const nova = new Map([['cn-a', ['data-[state=on]:flex', 'duration-300']]]);
    const rhea = new Map([
      ['cn-a', ['data-[state=on]:grid', 'duration-200', 'data-[active=true]:ring-1']],
      ['cn-b', ['data-pressed:flex', 'data-[state=on]:flex', 'group-data-popup-open/x:flex', 'ease-linear', 'duration-motion-moderate', 'data-[side=left]:flex']],
    ]);
    expect(unseen({ nova, rhea })).toEqual(['rhea cn-a: data-[active=true]:ring-1', 'rhea cn-b: data-[state=on]:flex', 'rhea cn-b: group-data-popup-open/x:flex', 'rhea cn-b: ease-linear']);
  });

  it('say why each name another style draws has no rule', () => {
    for (const style of SHADCN_STYLES) {
      const missing = report.ruled.filter((name) => !maps[style]!.has(name));
      expect(report.styles[style].noRule.map((entry) => entry.name)).toEqual(missing);
      for (const entry of report.styles[style].noRule) expect(entry.because, `${style} ${entry.name}`).toMatch(/^(shadcn's style-[a-z]+\.css has (no rule of this name|the rule with no class in it)\.|The patches take out every class of the rule shadcn has\.)$/);
    }
  });

  // A style file has two blocks: shadcn's rules, and below the marker the rules of the names t0
  // adds, which scripts/style-additions.test.ts holds to their fragments.
  it('list in `ruled` every name a file has a rule for, and in `additions` the names that shadcn has none for', () => {
    const ruled = new Set(report.ruled);
    for (const style of STYLES) {
      expect([...maps[style]!.keys()].filter((name) => !ruled.has(name)), style).toEqual([]);
    }
    for (const style of SHADCN_STYLES) {
      const shadcn = createStyleMap(shadcnPart(text(styleCssPath(style))));
      expect([...maps[style]!.keys()].filter((name) => !shadcn.has(name)).sort(), style).toEqual(Object.keys(report.additions));
    }
    expect([...ruled]).toEqual([...ruled].sort());
  });

  // K6 compares each part's names with shadcn's names, so it no longer reads what a name draws.
  // This holds the nova file to the nova rules of K6's oracle: each is the oracle's rule after the
  // house table and the patches, and nothing else. The oracle and the style files are read from
  // the same commit of shadcn-ui/ui, which the `source` of each names.
  describe('nova, against the rules of shadcn-classes.json', () => {
    const oracle = (JSON.parse(text(CLASSES_PATH)) as ShadcnClasses).rules;
    const missed: Unapplied[] = [];
    /** The names whose rule in a nova file is not the oracle's after the house table and the patches. */
    const differing = (css: string, unapplied: Unapplied[] = []) => {
      const nova = createStyleMap(css);
      return Object.entries(oracle)
        .filter(([name]) => !name.endsWith('-aria'))
        .filter(([name, rule]) => sorted(patched(name, housedRule(rule), patches, 'nova', unapplied)) !== sorted(nova.get(name) ?? []))
        .map(([name]) => name);
    };
    const nova = text(styleCssPath('nova'));

    it('is the rule of the oracle after the house table and the patches', () => {
      expect(differing(nova, missed)).toEqual([]);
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
      expect(differing(nova.slice(0, at) + body.replace(find, () => replace) + nova.slice(end))).toEqual([rule]);
    });

    it('has no patch of exact tokens that the oracle lacks', () => {
      expect(missed).toEqual([]);
    });
  });
});
