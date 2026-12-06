// Checks that every text color a registry part draws reaches WCAG AA (4.5:1) on the surface
// under it, for every built-in palette in light and dark, in every state its classes describe.
// How to read and maintain it: .claude/skills/verify-text-contrast/SKILL.md.
//
//   pnpm exec tsx verification/text-contrast/check.ts            compare with findings.json
//   pnpm exec tsx verification/text-contrast/check.ts --pairs    also list every pair measured
//   pnpm exec tsx verification/text-contrast/check.ts --record   rewrite findings.json
//
// Exit 0: the pairs below 4.5:1 are exactly the ones in findings.json. Exit 1: they differ.
// Exit 2: the check no longer describes the component sources.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ACCENTS,
  BASE_COLORS,
  COLOR_TOKENS,
  CONTRAST_PAIRS,
  DEFAULT_PRESET,
  compileTheme,
  contrastRatio,
  type ColorToken,
  type ThemeMode,
} from '../../packages/theme/src';
import {
  BLACK,
  WHITE,
  contrast,
  mixOklab,
  mixOklch,
  over,
  parseOklch,
  toRgb,
  withAlpha,
  type Lab,
  type Rgb,
} from './color';
import {
  IMPOSSIBLE,
  NO_TEXT,
  ROOTS,
  TEMPLATE_NO_TEXT,
  type Container,
  type Part,
  type Root,
} from './model';
import {
  alternatives,
  colorClasses,
  mentions,
  readComponentFile,
  splitVariants,
  type ColorClass,
  type ComponentFile,
  type Paint,
} from './source';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');
const UI_DIR = join(REPO, 'projects/registry/src/ui');
const FINDINGS = join(HERE, 'findings.json');
const MODES: readonly ThemeMode[] = ['light', 'dark'];
/** WCAG AA for text. The check's own number: the engine's MIN_TEXT_CONTRAST is code under test. */
const AA = 4.5;

const problems: string[] = [];

// ---- Sources -----------------------------------------------------------------------------

const files = new Map<string, ComponentFile>();
const lookup = (path: string): ComponentFile => {
  let file = files.get(path);
  if (!file) files.set(path, (file = readComponentFile(path, UI_DIR)));
  return file;
};
const short = (path: string) => relative(UI_DIR, path);

/** Top-level consts and cva calls that a modeled or excused member reads. */
const used = new Set<string>();

interface Choice {
  readonly label: string;
  readonly raw: string;
  readonly colors: readonly ColorClass[];
}

function choices(file: string, cls: string, member: string): Choice[] {
  const source = lookup(join(UI_DIR, file));
  const expr = source.classes.get(cls)?.members.get(member);
  if (!expr) {
    problems.push(
      `model: ${file} has no ${cls}.${member}. Update verification/text-contrast/model.ts.`,
    );
    return [];
  }
  const seen = new Set<string>();
  return alternatives(expr, source, lookup, used)
    .filter(
      (alt) =>
        !seen.has(`${alt.label}\n${alt.classes}`) && seen.add(`${alt.label}\n${alt.classes}`),
    )
    .map((alt) => ({ label: alt.label, raw: alt.classes, colors: colorClasses(alt.classes) }));
}

// ---- Tailwind variants -------------------------------------------------------------------

/** Variants that move a class onto a descendant or pseudo-element. */
const targets = (variant: string) =>
  ['*', '**', 'file', 'placeholder', 'before', 'after'].includes(variant) ||
  /^\[&[_>+~]/.test(variant);
/** Disabled controls are exempt from WCAG contrast, so their classes never apply here. */
const exempt = (cls: ColorClass) => cls.variants.some((v) => v.includes('disabled'));
const isIcon = (target: string) => /svg|icon/.test(target);

interface Chosen {
  readonly part: Part;
  readonly choice: Choice;
  readonly under: readonly { readonly when: string; readonly choice: Choice }[];
}

/** A state of one part in the chain, such as `1:data-highlighted`. */
type Atom = string;

function atomsOf(
  cls: ColorClass,
  variants: readonly string[],
  index: number,
  chain: readonly Chosen[],
): Atom[] {
  return variants
    .filter((v) => v !== 'dark')
    .map((v) => {
      const group = /^group-(.+)\/([\w-]+)$/.exec(v);
      if (group) {
        for (let j = index - 1; j >= 0; j--) {
          if (chain[j]!.choice.raw.split(/\s+/).includes(`group/${group[2]}`))
            return `${j}:${group[1]}`;
        }
      }
      return `${index}:${v}`;
    });
}

interface Candidate {
  readonly cls: ColorClass;
  readonly atoms: readonly Atom[];
  readonly dark: boolean;
}

/**
 * The classes that can win the cascade: active ones not beaten by an active class with more
 * variants. Tailwind emits a class with a superset of variants later, so it wins. Classes whose
 * variants are not nested are all returned, and the caller checks each.
 */
function winners(
  candidates: readonly Candidate[],
  state: ReadonlySet<Atom>,
  mode: ThemeMode,
): ColorClass[] {
  const active = candidates.filter(
    (c) => (!c.dark || mode === 'dark') && c.atoms.every((a) => state.has(a)),
  );
  const key = (c: Candidate) => [...c.atoms, ...(c.dark ? ['dark'] : [])];
  const beats = (x: Candidate, y: Candidate) => {
    const kx = key(x);
    const ky = key(y);
    return kx.length > ky.length && ky.every((a) => kx.includes(a));
  };
  const maximal = active.filter((c) => !active.some((d) => beats(d, c)));
  // Same variants: the later class wins, as tailwind-merge and the stylesheet both have it.
  const last = new Map<string, Candidate>();
  for (const c of maximal) last.set(key(c).sort().join(' '), c);
  return [...last.values()].map((c) => c.cls);
}

// ---- Measuring ---------------------------------------------------------------------------

interface Theme {
  readonly palette: string;
  readonly mode: ThemeMode;
  readonly color: (token: ColorToken) => Lab;
  readonly surface: (container: Container) => Rgb;
}

function themes(): Theme[] {
  const all: Theme[] = [];
  for (const baseColor of BASE_COLORS) {
    for (const accent of ACCENTS) {
      const compiled = compileTheme({ ...DEFAULT_PRESET, baseColor, accent });
      for (const mode of MODES) {
        const parsed = new Map<ColorToken, Lab>();
        for (const token of COLOR_TOKENS) parsed.set(token, parseOklch(compiled[mode][token]));
        const color = (token: ColorToken) => parsed.get(token)!;
        // Same stacking as surfaceColor() in contrast.ts: page over the canvas, the rest over the page.
        const page = over(color('background'), toRgb(mode === 'light' ? WHITE : BLACK));
        all.push({
          palette: `${baseColor}/${accent}`,
          mode,
          color,
          surface: (c) => (c.surface === 'background' ? page : over(color(c.surface), page)),
        });
      }
    }
  }
  return all;
}

function resolvePaint(paint: Paint, theme: Theme): Lab | undefined {
  switch (paint.kind) {
    case 'transparent':
      return undefined;
    case 'token':
      return withAlpha(theme.color(paint.token), paint.alpha);
    case 'fixed':
      return withAlpha(paint.color === 'black' ? BLACK : WHITE, paint.alpha);
    case 'mix':
      return (paint.space === 'oklab' ? mixOklab : mixOklch)(
        theme.color(paint.first),
        theme.color(paint.second),
        paint.share,
      );
  }
}

interface Pair {
  readonly where: string;
  readonly text: string;
  readonly on: string;
  readonly mode: ThemeMode;
  min: number;
  minPalette: string;
  readonly failing: string[];
}

const pairs = new Map<string, Pair>();
const ALL_THEMES = themes();
let measurements = 0;
const skippedIcons = new Set<string>();

function measure(
  where: string,
  textDesc: string,
  text: Paint | ColorToken,
  layers: readonly ColorClass[],
  container: Container,
  mode: ThemeMode,
): void {
  const on = [...[...layers].reverse().map((l) => l.raw), container.name].join(' over ');
  const id = `${where} | ${textDesc} | ${on} | ${mode}`;
  if (pairs.has(id)) return;
  const pair: Pair = {
    where,
    text: textDesc,
    on,
    mode,
    min: Infinity,
    minPalette: '',
    failing: [],
  };
  pairs.set(id, pair);
  for (const theme of ALL_THEMES) {
    if (theme.mode !== mode) continue;
    let surface = theme.surface(container);
    for (const layer of layers) {
      const color = resolvePaint(layer.paint, theme);
      if (color) surface = over(color, surface);
    }
    const ink = typeof text === 'string' ? theme.color(text) : resolvePaint(text, theme);
    if (!ink) throw new Error(`${where}: text cannot be transparent (${textDesc})`);
    const ratio = contrast(over(ink, surface), surface);
    measurements++;
    if (ratio < pair.min) {
      pair.min = ratio;
      pair.minPalette = theme.palette;
    }
    if (ratio < AA) pair.failing.push(theme.palette);
  }
}

const describe = (c: Chosen) => {
  const member = c.part.member && c.part.member !== 'classes' ? `.${c.part.member}` : '';
  return `${c.part.file} ${c.part.cls}${member}${c.choice.label ? ` [${c.choice.label}]` : ''}`;
};

/** Measures the last part of `chain` in every state of the chain, in every container. */
function measureChain(chain: readonly Chosen[], containers: readonly Container[]): void {
  const leafIndex = chain.length - 1;
  const leaf = chain[leafIndex]!;
  const where = describe(leaf);

  const own = chain.map((c, i) => {
    const plain = c.choice.colors.filter((cls) => !exempt(cls) && !cls.variants.some(targets));
    const candidate = (cls: ColorClass): Candidate => ({
      cls,
      atoms: atomsOf(cls, cls.variants, i, chain),
      dark: cls.variants.includes('dark'),
    });
    return {
      bg: plain.filter((cls) => cls.property === 'bg').map(candidate),
      text: plain.filter((cls) => cls.property === 'text').map(candidate),
      under: c.under.map((u) => ({
        when: `${i}:${u.when}`,
        bg: u.choice.colors.filter((cls) => cls.property === 'bg' && !exempt(cls)).map(candidate),
      })),
    };
  });

  // Classes the leaf puts on a descendant or pseudo-element: links, placeholder, file button.
  const inner = new Map<string, Candidate[]>();
  for (const cls of leaf.choice.colors) {
    const at = cls.variants.findIndex(targets);
    if (at === -1 || exempt(cls)) continue;
    const target = cls.variants.slice(at).join(':');
    if (isIcon(target)) {
      skippedIcons.add(`${where}: ${cls.raw}`);
      continue;
    }
    if (cls.property === 'bg') {
      if (cls.paint.kind !== 'transparent')
        problems.push(
          `${where}: ${cls.raw} puts a background on an inner element, which the check does not model.`,
        );
      continue;
    }
    const host = cls.variants.slice(0, at);
    const list = inner.get(target) ?? [];
    list.push({ cls, atoms: atomsOf(cls, host, leafIndex, chain), dark: host.includes('dark') });
    inner.set(target, list);
  }

  const atoms = new Set<Atom>();
  for (const part of own) {
    for (const c of [...part.bg, ...part.text]) c.atoms.forEach((a) => atoms.add(a));
    for (const u of part.under) {
      atoms.add(u.when);
      for (const c of u.bg) c.atoms.forEach((a) => atoms.add(a));
    }
  }
  for (const list of inner.values()) for (const c of list) c.atoms.forEach((a) => atoms.add(a));
  const atomList = [...atoms];
  if (atomList.length > 16) throw new Error(`${where}: too many states to enumerate`);

  for (const mode of MODES) {
    for (let bits = 0; bits < 1 << atomList.length; bits++) {
      const state = new Set(atomList.filter((_, i) => bits & (1 << i)));
      if (chain.some((_, i) => IMPOSSIBLE.some((set) => set.every((v) => state.has(`${i}:${v}`)))))
        continue;

      // Every stack of layers the cascade can produce, bottom first.
      let stacks: ColorClass[][] = [[]];
      const push = (candidates: readonly Candidate[]) => {
        const won = winners(candidates, state, mode);
        if (won.length > 0) stacks = stacks.flatMap((s) => won.map((w) => [...s, w]));
      };
      for (const part of own) {
        for (const u of part.under) if (state.has(u.when)) push(u.bg);
        push(part.bg);
      }

      // The leaf's text color, or the nearest one above it.
      let inks: { desc: string; paint: Paint | undefined }[] = [];
      for (let i = leafIndex; i >= 0 && inks.length === 0; i--) {
        inks = winners(own[i]!.text, state, mode).map((cls) => ({
          desc: i === leafIndex ? cls.raw : `${cls.raw} from ${chain[i]!.part.cls}`,
          paint: cls.paint,
        }));
      }

      for (const container of containers) {
        for (const stack of stacks) {
          if (inks.length === 0)
            measure(
              where,
              `text-${container.text} from the ${container.name}`,
              container.text,
              stack,
              container,
              mode,
            );
          for (const ink of inks) measure(where, ink.desc, ink.paint!, stack, container, mode);
          for (const [, candidates] of inner) {
            for (const cls of winners(candidates, state, mode))
              measure(where, cls.raw, cls.paint, stack, container, mode);
          }
        }
      }
    }
  }
}

function walk(part: Part, above: readonly Chosen[], containers: readonly Container[]): void {
  const labelOf = (cls: string) =>
    above.find((c) => c.part.file === part.file && c.part.cls === cls)?.choice.label;
  for (const choice of choices(part.file, part.cls, part.member ?? 'classes')) {
    const sameClass = labelOf(part.cls);
    if (sameClass !== undefined && sameClass !== choice.label) continue;
    const under = (part.under ?? []).flatMap((u) =>
      choices(part.file, u.cls, u.member)
        .filter(
          (c) =>
            (labelOf(u.cls) ?? c.label) === c.label && (u.only === undefined || u.only === c.label),
        )
        .map((c) => ({ when: u.when, choice: c })),
    );
    const chain = [...above, { part, choice, under }];
    measureChain(chain, containers);
    for (const child of part.children ?? []) walk(child, chain, containers);
  }
}

// ---- Checks ------------------------------------------------------------------------------

/** The check's color math against the engine's, and against two known values. */
function checkColorMath(): void {
  const white = toRgb(WHITE);
  const black = toRgb(BLACK);
  if (Math.abs(contrast(white, black) - 21) > 1e-6)
    problems.push('color math: black on white is not 21:1.');
  const red = toRgb(parseOklch('oklch(0.627955 0.257683 29.2339)'));
  if (Math.abs(contrast(red, black) - (0.2126 + 0.05) / 0.05) > 0.01)
    problems.push('color math: sRGB red on black is not 5.25:1.');
  for (const baseColor of BASE_COLORS) {
    for (const accent of ACCENTS) {
      const compiled = compileTheme({ ...DEFAULT_PRESET, baseColor, accent });
      for (const mode of MODES) {
        for (const [text, surface] of CONTRAST_PAIRS) {
          const theirs = contrastRatio(compiled[mode][text], compiled[mode][surface]);
          const under = toRgb(parseOklch(compiled[mode][surface]));
          const ours = contrast(over(parseOklch(compiled[mode][text]), under), under);
          if (Math.abs(theirs - ours) > 1e-6) {
            problems.push(
              `color math: ${baseColor}/${accent} ${mode} ${text} on ${surface} reads ${ours.toFixed(4)} here and ${theirs.toFixed(4)} in contrast.ts.`,
            );
            return;
          }
        }
      }
    }
  }
}

/** Every color class in the component sources is modeled or excused. */
function checkCoverage(): void {
  const modeled = new Set<string>();
  const add = (p: Part) => {
    modeled.add(`${p.file}#${p.cls}.${p.member ?? 'classes'}`);
    for (const u of p.under ?? []) modeled.add(`${p.file}#${u.cls}.${u.member}`);
    (p.children ?? []).forEach(add);
  };
  ROOTS.forEach(add);
  const excused = new Set(NO_TEXT.map((n) => `${n.file}#${n.cls}.${n.member}`));
  for (const n of NO_TEXT) {
    if (choices(n.file, n.cls, n.member).every((c) => c.colors.length === 0))
      problems.push(
        `model: NO_TEXT lists ${n.file} ${n.cls}.${n.member}, which sets no color. Remove the entry.`,
      );
  }
  const templateExcused = new Set(TEMPLATE_NO_TEXT.map((t) => `${t.file}#${t.cls} ${t.raw}`));
  const templateSeen = new Set<string>();

  for (const dir of readdirSync(UI_DIR).sort()) {
    for (const name of readdirSync(join(UI_DIR, dir)).sort()) {
      if (!name.endsWith('.ts') || name.endsWith('.spec.ts')) continue;
      const source = lookup(join(UI_DIR, dir, name));
      const file = short(source.path);
      for (const cls of source.classes.values()) {
        for (const [member, expr] of cls.members) {
          const read = new Set<string>();
          const followed = new Set(
            alternatives(expr, source, lookup, read).flatMap((a) =>
              colorClasses(a.classes).map((c) => c.raw),
            ),
          );
          const mentioned = mentions(expr, source, lookup);
          const lost = [
            ...[...mentioned.colors].filter((raw) => !followed.has(raw)),
            ...[...mentioned.names]
              .filter((name) => !read.has(name))
              .map((name) => name.split('#')[1]!),
          ];
          if (lost.length > 0)
            problems.push(
              `coverage: the check cannot follow how ${file} ${cls.name}.${member} builds its classes (lost: ${lost.join(', ')}). Teach alternatives() in verification/text-contrast/source.ts the new shape.`,
            );
          const sets = followed.size > 0 || mentioned.colors.size > 0 || mentioned.names.size > 0;
          const id = `${file}#${cls.name}.${member}`;
          if (sets && !modeled.has(id) && !excused.has(id))
            problems.push(
              `coverage: ${file} ${cls.name}.${member} sets a text or background color and is not in the model. Add it to ROOTS in verification/text-contrast/model.ts, or to NO_TEXT if it never has text on it.`,
            );
        }
        for (const text of cls.decoratorStrings) {
          for (const color of colorClasses(text.replace(/[<>="'`]/g, ' '))) {
            const id = `${file}#${cls.name} ${color.raw}`;
            templateSeen.add(id);
            if (!templateExcused.has(id))
              problems.push(
                `coverage: the template of ${file} ${cls.name} sets ${color.raw}, which the check cannot place. Move the classes into a class member, or add it to TEMPLATE_NO_TEXT in verification/text-contrast/model.ts if the element holds no text.`,
              );
          }
        }
      }
      for (const [constant, value] of [
        ...source.consts,
        ...[...source.cvas].map(
          ([n, c]) =>
            [
              n,
              [c.base, ...Object.values(c.variants).flatMap((v) => Object.values(v))].join(' '),
            ] as const,
        ),
      ]) {
        if (colorClasses(value).length > 0 && !used.has(`${source.path}#${constant}`))
          problems.push(
            `coverage: ${file} ${constant} sets a text or background color, and no modeled part reads it.`,
          );
      }
    }
  }
  for (const id of templateExcused) {
    if (!templateSeen.has(id))
      problems.push(
        `model: TEMPLATE_NO_TEXT lists ${id}, which is no longer in the source. Remove the entry.`,
      );
  }
}

/** Files whose content the check depends on. The skill records this hash when it is confirmed. */
function fingerprint(): string {
  const covered = [
    ...[...files.keys()].map((path) => relative(REPO, path)),
    'packages/theme/src/theme/compile.ts',
    'packages/theme/src/theme/contrast.ts',
    'packages/theme/src/theme/palette-data.ts',
    'packages/theme/src/theme/preset.ts',
    'projects/registry/src/lib/utils.ts',
  ].sort();
  const hash = createHash('sha256');
  for (const path of covered) hash.update(`${path}\0${readFileSync(join(REPO, path), 'utf8')}\0`);
  return hash.digest('hex').slice(0, 12);
}

// ---- Report ------------------------------------------------------------------------------

interface Finding {
  readonly where: string;
  readonly text: string;
  readonly on: string;
  readonly mode: ThemeMode;
  /** Palettes below 4.5:1, out of 126. */
  readonly palettes: number;
  readonly worst: number;
  readonly worstPalette: string;
}

const idOf = (f: Pick<Finding, 'where' | 'text' | 'on' | 'mode'>) =>
  `${f.where} | ${f.text} | ${f.on} | ${f.mode}`;
const utility = (raw: string) => splitVariants(raw.split(' ')[0]!).pop()!;

/** Prints findings grouped by text color and the layer right under it, worst first. */
function print(list: readonly Finding[]): void {
  const groups = new Map<string, Finding[]>();
  for (const f of list) {
    const top = f.on.split(' over ')[0]!;
    const key = `${utility(f.text)} on ${top.includes('-') ? utility(top) : 'the container'}`;
    groups.set(key, [...(groups.get(key) ?? []), f]);
  }
  const worstOf = (fs: readonly Finding[]) => fs.reduce((x, y) => (y.worst < x.worst ? y : x));
  for (const [key, fs] of [...groups].sort((x, y) => worstOf(x[1]).worst - worstOf(y[1]).worst)) {
    console.log(`  ${key}`);
    for (const mode of MODES) {
      const inMode = fs.filter((f) => f.mode === mode);
      if (inMode.length === 0) continue;
      const worst = worstOf(inMode);
      const most = Math.max(...inMode.map((f) => f.palettes));
      console.log(
        `    ${mode}: worst ${worst.worst.toFixed(2)}:1 in ${worst.worstPalette}, up to ${most} of ${ALL_THEMES.length / 2} palettes below ${AA}:1`,
      );
    }
    for (const where of [
      ...new Set(
        fs.map(
          (f) =>
            `${f.where}: ${f.text}  on  ${f.on.split(' over ').slice(0, -1).join(' over ') || 'the container'}`,
        ),
      ),
    ])
      console.log(`      ${where}`);
  }
}

function main(): number {
  const args = new Set(process.argv.slice(2));
  checkColorMath();
  for (const root of ROOTS) walk(root, [], (root as Root).on);
  checkCoverage();

  const found: Finding[] = [...pairs.values()]
    .filter((p) => p.failing.length > 0)
    .map((p) => ({
      where: p.where,
      text: p.text,
      on: p.on,
      mode: p.mode,
      palettes: p.failing.length,
      worst: Math.round(p.min * 100) / 100,
      worstPalette: p.minPalette,
    }))
    .sort((x, y) => idOf(x).localeCompare(idOf(y)));

  if (args.has('--pairs')) {
    for (const p of [...pairs.values()].sort((x, y) => x.min - y.min))
      console.log(
        `${p.min.toFixed(2).padStart(6)}  ${p.mode.padEnd(5)}  ${p.where} | ${p.text} | ${p.on}  (worst: ${p.minPalette})`,
      );
    for (const icon of [...skippedIcons].sort()) console.log(`  icon, not measured: ${icon}`);
    console.log('');
  }

  console.log(
    `text-contrast: ${pairs.size} text-on-surface pairs, ${measurements} measurements over ${ALL_THEMES.length / 2} palettes in light and dark.`,
  );
  console.log(`Covered sources fingerprint: ${fingerprint()}`);

  if (problems.length > 0) {
    console.log(`\nOUT OF STEP: the check does not describe the code (${new Set(problems).size}):`);
    for (const p of new Set(problems)) console.log(`  ${p}`);
    return 2;
  }

  if (args.has('--record')) {
    writeFileSync(FINDINGS, `${JSON.stringify(found, null, 2)}\n`);
    console.log(`\nRecorded ${found.length} findings in ${relative(REPO, FINDINGS)}.`);
    return 0;
  }

  const recorded: Finding[] = existsSync(FINDINGS)
    ? JSON.parse(readFileSync(FINDINGS, 'utf8'))
    : [];
  const recordedById = new Map(recorded.map((f) => [idOf(f), f]));
  const foundById = new Map(found.map((f) => [idOf(f), f]));
  const fresh = found.filter((f) => !recordedById.has(idOf(f)));
  const gone = recorded.filter((f) => !foundById.has(idOf(f)));
  const moved = found.filter((f) => {
    const before = recordedById.get(idOf(f));
    return (
      before &&
      (before.palettes !== f.palettes ||
        before.worst !== f.worst ||
        before.worstPalette !== f.worstPalette)
    );
  });
  const open = found.filter((f) => recordedById.has(idOf(f)));

  if (open.length > 0) {
    console.log(`\nOPEN: ${open.length} pairs below ${AA}:1 that findings.json already records:`);
    print(open);
  }
  if (fresh.length > 0) {
    console.log(`\nNEW: ${fresh.length} pairs below ${AA}:1 that findings.json does not record:`);
    print(fresh);
  }
  if (moved.length > 0) {
    console.log(`\nCHANGED: ${moved.length} recorded findings now measure differently:`);
    for (const f of moved) {
      const before = recordedById.get(idOf(f))!;
      console.log(
        `  ${idOf(f)}\n    now ${f.palettes} palettes, worst ${f.worst.toFixed(2)}:1 in ${f.worstPalette}; was ${before.palettes} palettes, worst ${before.worst.toFixed(2)}:1 in ${before.worstPalette}`,
      );
    }
  }
  if (gone.length > 0) {
    console.log(`\nGONE: ${gone.length} recorded findings no longer occur:`);
    print(gone);
  }

  if (fresh.length + moved.length + gone.length > 0) {
    console.log('\nFAIL: the pairs below 4.5:1 differ from findings.json.');
    return 1;
  }
  console.log(
    found.length === 0
      ? '\nPASS: every pair reaches 4.5:1.'
      : `\nUNCHANGED: nothing below 4.5:1 beyond the ${found.length} open findings.`,
  );
  return 0;
}

let exitCode: number;
try {
  exitCode = main();
} catch (error) {
  // source.ts throws when it meets a class or a shape it cannot read.
  console.log(
    `\nOUT OF STEP: the check does not describe the code (1):\n  ${(error as Error).message}`,
  );
  exitCode = 2;
}
process.exit(exitCode);
