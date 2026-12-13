// The rules t0 adds to the style files for `cn-*` names shadcn does not have: the committed files
// are what the fragments of projects/registry/style-additions say, they reach only an element
// inside their style, and a fragment that breaks a rule of the repo is refused.
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import { afterEach, describe, expect, it } from 'vitest';

import { scaled } from '../projects/registry/testing/timeouts';
import { PAGE_STYLES, pageSheetPath, previewStyleSheets, styleSheetPath } from './create-preview';
import { ADDITIONS_DIR, MARKER, additionsPart, appendAdditions, buildAdditions, shadcnPart, type Addition, type Fragment } from './style-additions';
import { REPORT_PATH, SOURCE_UI_DIR, STYLES, createStyleMap, styleCssPath, type StyleName } from './styles';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path: string, root = ROOT) => readFileSync(join(root, path), 'utf8');
const committed = readdirSync(join(ROOT, ADDITIONS_DIR)).filter((file) => file.endsWith('.json'));

/** The selectors of a stylesheet that name a `cn-*` class and do not ask for the class of `style` around it. */
function outside(css: string, style: StyleName): string[] {
  const found: string[] = [];
  const within = new RegExp(`\\.style-${style}(?![\\w-])`);
  postcss.parse(css).walkRules((rule) => {
    let inside = false;
    for (let parent = rule.parent; parent; parent = parent.parent as typeof parent) if (parent.type === 'rule' && (parent as postcss.Rule).selectors.every((selector) => within.test(selector))) inside = true;
    if (!inside) found.push(...rule.selectors.filter((selector) => selector.includes('.cn-') && !within.test(selector.slice(0, selector.indexOf('.cn-')))));
  });
  return found;
}

describe('the committed additions', () => {
  it('are what the fragments say. If not, run: pnpm exec tsx scripts/gen-style-additions.ts', () => {
    const built = buildAdditions(ROOT);
    expect(built.problems).toEqual([]);
    expect([...built.files.keys()]).toEqual([...STYLES.map(styleCssPath), REPORT_PATH]);
    for (const [path, text] of built.files) expect(read(path) === text, `${path} is current`).toBe(true);
  });

  it('give every name of every fragment a rule in all eight styles, and the report its fragment', () => {
    const named = committed.flatMap((file) => Object.keys(JSON.parse(read(`${ADDITIONS_DIR}/${file}`)) as Fragment).map((name) => [name, `${ADDITIONS_DIR}/${file}`] as const));
    const report = JSON.parse(read(REPORT_PATH)) as { ruled: string[]; additions: Record<string, string> };
    expect(report.additions).toEqual(Object.fromEntries(named));
    for (const style of STYLES) {
      const rules = createStyleMap(read(styleCssPath(style)));
      expect(named.filter(([name]) => !rules.get(name)?.length), style).toEqual([]);
    }
    expect(named.filter(([name]) => !report.ruled.includes(name))).toEqual([]);
  });

  it('are in a file with the name of a component', () => {
    const folders = readdirSync(join(ROOT, SOURCE_UI_DIR));
    expect(committed.filter((file) => !folders.includes(file.replace(/\.json$/, '')))).toEqual([]);
  });

  it('sit with every other rule of a style file under the class of the style', () => {
    for (const style of STYLES) {
      const top = postcss.parse(read(styleCssPath(style))).nodes.filter((node) => node.type !== 'comment');
      expect([...new Set(top.map((node) => (node.type === 'rule' ? node.selector : node.toString().slice(0, 60))))], style).toEqual([`.style-${style}`]);
    }
  });

  // /create keeps the stylesheet of every style it has shown in the document, and a page draws with
  // rhea's beside the docs app's own, so a rule with no style in its selector would reach both.
  // Compiling also stops at a breakpoint that FRAMED does not hold.
  it(
    'compile to no rule outside the class of the style, in the preview of the create page and in a page',
    async () => {
      const sheets = await previewStyleSheets(ROOT);
      const all = [...STYLES.map((style) => [style, styleSheetPath(style)] as const), ...PAGE_STYLES.map((style) => [style, pageSheetPath(style)] as const)];
      expect(sheets.size).toBe(all.length);
      for (const [style, path] of all) {
        const css = sheets.get(path)!;
        expect(css, path).toContain('.cn-button');
        expect(outside(css, style), path).toEqual([]);
      }
    },
    scaled(60_000),
  );

  it('would name a rule outside the class of the style', () => {
    expect(outside('@layer base{.style-rhea .cn-a{color:red}.style-rhea{.cn-b{color:red}}}', 'rhea')).toEqual([]);
    expect(outside('@layer base{.cn-a:hover{color:red}.style-nova .cn-b,.style-rhea .cn-c{color:red}@media print{.cn-d .style-rhea{color:red}}}', 'rhea')).toEqual(['.cn-a:hover', '.style-nova .cn-b', '.cn-d .style-rhea']);
  });
});

describe('a fragment', () => {
  const roots: string[] = [];
  afterEach(() => roots.splice(0).forEach((root) => rmSync(root, { recursive: true, force: true })));

  /** A repo with shadcn's part of the committed style files, the components `one` and `two`, and the fragments. */
  function repo(fragments: Readonly<Record<string, unknown>>): string {
    const root = mkdtempSync(join(tmpdir(), 't0-style-additions-'));
    roots.push(root);
    const write = (path: string, text: string) => {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    };
    for (const style of STYLES) write(styleCssPath(style), shadcnPart(read(styleCssPath(style))));
    const report = JSON.parse(read(REPORT_PATH)) as { ruled: string[]; additions: Record<string, string> };
    write(REPORT_PATH, `${JSON.stringify({ ...report, ruled: report.ruled.filter((name) => !(name in report.additions)), additions: {} }, null, 2)}\n`);
    for (const folder of ['one', 'two']) write(`${SOURCE_UI_DIR}/${folder}/${folder}.ts`, '');
    for (const [folder, fragment] of Object.entries(fragments)) write(`${ADDITIONS_DIR}/${folder}.json`, typeof fragment === 'string' ? fragment : JSON.stringify(fragment));
    return root;
  }
  const addition = (rest: Partial<Addition>): Addition => ({ why: 'A reason.', like: null, ...rest });
  const problems = (rest: Partial<Addition>, name = 'cn-one') => buildAdditions(repo({ one: { [name]: addition(rest) } })).problems.map((problem) => problem.replace(`${ADDITIONS_DIR}/one.json: ${name}: `, ''));
  const ruleOf = (rest: Partial<Addition>, style: StyleName) => {
    const built = buildAdditions(repo({ one: { 'cn-one': addition(rest) } }));
    expect(built.problems).toEqual([]);
    return createStyleMap(built.files.get(styleCssPath(style))!).get('cn-one');
  };

  it('starts in each style from the rule that style has for `like`', () => {
    for (const style of STYLES) {
      const badge = createStyleMap(shadcnPart(read(styleCssPath(style)))).get('cn-badge');
      expect(ruleOf({ like: 'cn-badge' }, style), style).toEqual(badge);
    }
    expect(ruleOf({ like: 'cn-tabs-list' }, 'rhea')).toContain('rounded-2xl');
    expect(ruleOf({ like: 'cn-tabs-list' }, 'lyra')).toContain('rounded-none');
  });

  it('takes `remove` off, writes `add` behind, and then does what `styles` says for the style', () => {
    const rest = { add: ['flex', 'h-8', 'bg-muted'], styles: { sera: { remove: ['h-8'], add: ['h-10', 'border'] } } };
    expect(ruleOf(rest, 'rhea')).toEqual(['flex', 'h-8', 'bg-muted']);
    expect(ruleOf(rest, 'sera')).toEqual(['flex', 'bg-muted', 'h-10', 'border']);
    const like = ruleOf({ like: 'cn-tabs-list', remove: ['p-[3px]'], add: ['p-1'] }, 'vega')!;
    expect(like).not.toContain('p-[3px]');
    expect(like.at(-1)).toBe('p-1');
  });

  it('writes one block below the marker, sorted by name, changes nothing above it, and is undone by taking the fragment away', () => {
    const root = repo({ two: { 'cn-two-b': addition({ add: ['flex'] }), 'cn-two-a': addition({ add: ['grid'] }) }, one: { 'cn-one': addition({ add: ['p-2'] }) } });
    const before = new Map([...STYLES.map(styleCssPath), REPORT_PATH].map((path) => [path, read(path, root)]));
    const first = appendAdditions(root);
    expect(first.problems).toEqual([]);
    expect(first.written).toHaveLength(STYLES.length + 1);
    for (const style of STYLES) {
      const css = read(styleCssPath(style), root);
      expect(css.startsWith(before.get(styleCssPath(style))!), style).toBe(true);
      expect(css.slice(before.get(styleCssPath(style))!.length), style).toBe(
        `\n${MARKER}\n.style-${style} {\n  .cn-one {\n    @apply p-2;\n  }\n\n  .cn-two-a {\n    @apply grid;\n  }\n\n  .cn-two-b {\n    @apply flex;\n  }\n}\n`,
      );
      expect(shadcnPart(css), style).toBe(before.get(styleCssPath(style)));
    }
    const report = JSON.parse(read(REPORT_PATH, root)) as { ruled: string[]; additions: Record<string, string> };
    expect(report.additions).toEqual({ 'cn-one': `${ADDITIONS_DIR}/one.json`, 'cn-two-a': `${ADDITIONS_DIR}/two.json`, 'cn-two-b': `${ADDITIONS_DIR}/two.json` });
    expect(report.ruled).toEqual([...(JSON.parse(before.get(REPORT_PATH)!) as { ruled: string[] }).ruled, 'cn-one', 'cn-two-a', 'cn-two-b'].sort());
    // Again, with nothing changed, and then with the fragments gone.
    expect(appendAdditions(root).written).toEqual([]);
    rmSync(join(root, ADDITIONS_DIR), { recursive: true });
    appendAdditions(root);
    for (const [path, text] of before) expect(read(path, root) === text, path).toBe(true);
  });

  it('is read by createStyleMap from the second block as from the first', () => {
    const map = createStyleMap(`.style-nova {\n  .cn-a { @apply flex; }\n}\n${additionsPart('nova', new Map([['cn-b', ['grid', 'p-2']]]))}`);
    expect([...map]).toEqual([['cn-a', ['flex']], ['cn-b', ['grid', 'p-2']]]);
  });

  it('is refused for a name that shadcn has a rule for, that another fragment adds, or that no style could draw', () => {
    expect(problems({ add: ['flex'] }, 'cn-badge')[0]).toMatch(/^shadcn has a rule of this name, which is above the marker in vega, nova/);
    // A name whose rule t0 has in no style, or in some, is shadcn's all the same.
    expect(problems({ add: ['flex'] }, 'cn-trace-collapsible-content')[0]).toMatch(/^shadcn has a rule of this name/);
    expect(problems({ add: ['flex'] }, 'cn-accordion')[0]).toMatch(/^shadcn has a rule of this name/);
    for (const name of ['cn-font-heading', 'cn-menu-target']) expect(problems({ add: ['flex'] }, name)[0], name).toMatch(/^the house table writes/);
    for (const name of ['one', 'cn-One', 'cn-one-aria']) expect(problems({ add: ['flex'] }, name)[0], name).toMatch(/a name is cn-<component>-<part>/);
    const both = { 'cn-one': addition({ add: ['flex'] }) };
    expect(buildAdditions(repo({ one: both, two: both })).problems).toEqual([`${ADDITIONS_DIR}/two.json: cn-one: ${ADDITIONS_DIR}/one.json adds this name too.`]);
    expect(buildAdditions(repo({ three: both })).problems[0]).toMatch(/src\/ui\/three does not exist/);
  });

  it('is refused when `like` has no rule in some style, or a token it takes off is nowhere', () => {
    expect(problems({ like: 'cn-accordion' })[0]).toMatch(/^like is cn-accordion, which shadcn has no rule for in vega, nova, lyra, sera/);
    expect(problems({ like: 'cn-two', add: ['flex'] })[0]).toMatch(/no rule for in vega, nova, maia, lyra, mira, luma, sera, rhea/);
    expect(problems({ like: 'cn-badge', remove: ['rounded-8xl'] })).toEqual(['it removes rounded-8xl, which cn-badge has in no style.']);
    expect(problems({ remove: ['flex'], add: ['grid'] })).toEqual(['it removes flex, which an empty rule does not have.']);
    expect(problems({ add: ['grid'], styles: { lyra: { remove: ['flex'] } } })).toEqual(['in lyra, styles removes flex, which the rule does not have.']);
  });

  it('is refused when its rule is empty in a style', () => {
    expect(problems({})).toEqual(['in every style, the rule is empty.']);
    expect(problems({ add: ['flex'], styles: { mira: { remove: ['flex'] } } })).toEqual(['in mira, the rule is empty.']);
  });

  it.each([
    ['disabled:opacity-50', /has disabled:opacity-50, which the house table .* writes as data-disabled:opacity-50/],
    ['pl-2', /has pl-2, .* writes as ps-2/],
    ['translate-x-2', /lacks rtl:-translate-x-2/],
    ['data-vertical:h-4', /writes as data-\[orientation=vertical\]:h-4/],
    ['data-open:animate-in', /writes as motion-presence/],
    ['duration-200', /has duration-200\. Motion comes from/],
    ['hover:delay-75', /has hover:delay-75\. Motion comes from/],
    ['duration-(--speed)', /has duration-\(--speed\)\. Motion comes from/],
    ['hover:delay-(--wait)', /has hover:delay-\(--wait\)\. Motion comes from/],
    ['ease-(--curve)', /has ease-\(--curve\)\. Motion comes from/],
    ['ease-in-out', /has ease-in-out\. Motion comes from/],
    ['ease-[cubic-bezier(0.22,1,0.36,1)]', /Motion comes from/],
    ['animate-pulse', /has animate-pulse\. Motion comes from/],
    ['animate-[wiggle_1s_infinite]', /Motion comes from/],
    ['[transition-duration:200ms]', /Motion comes from/],
    ['motion-reduce:hidden', /motion\.css handles reduced motion once/],
    ['data-[state=open]:flex', /a state that ui-sdk never sets/],
    ['group-data-popup-open/x:flex', /a state that ui-sdk never sets/],
  ])('is refused with the token %s', (token, why) => {
    const found = problems({ add: [token] });
    expect(found.some((problem) => why.test(problem)), found.join('\n')).toBe(true);
    // The same token in the rule it starts from, or in one style alone, is named with the styles.
    expect(problems({ add: ['block'], styles: { luma: { add: [token] } } }).some((problem) => why.test(problem) && problem.startsWith('in luma, '))).toBe(true);
  });

  it('is refused with what its `like` brings, until it takes that off', () => {
    const nav = { like: 'cn-navigation-menu-positioner', remove: ['duration-300', 'ease-[cubic-bezier(0.22,1,0.36,1)]'], add: ['duration-motion-moderate', 'ease-motion-out'] };
    expect(problems({ like: nav.like }).join('\n')).toMatch(/in every style, the rule has duration-300/);
    expect(problems(nav)).toEqual([]);
    expect(problems({ like: 'cn-input' }).join('\n')).toMatch(/in nova, lyra, the rule has disabled:bg-input\/50 dark:disabled:bg-input\/80, which .* writes as data-disabled:bg-input\/50 dark:data-disabled:bg-input\/80/);
  });

  it('is refused with a transition beside a utility that writes its own', () => {
    for (const driver of ['motion-press', 'motion-morph', 'motion-fold']) expect(problems({ add: [driver, 'hover:transition-none'] })[0], driver).toMatch(new RegExp(`has hover:transition-none beside ${driver}`));
    for (const owner of ['motion-reveal', 'motion-collapse', 'motion-indicator']) expect(problems({ add: [owner, 'transition-colors'] })[0], owner).toMatch(new RegExp(`has transition-colors beside ${owner}`));
    expect(problems({ add: ['transition-colors', 'duration-motion-fast', 'ease-motion-out'] })).toEqual([]);
  });

  it('is refused with a driver beside a utility that needs the element to itself, which motion-follow does not', () => {
    for (const owner of ['motion-fold', 'motion-wipe', 'motion-draw', 'motion-roll', 'motion-reveal', 'motion-collapse', 'motion-indicator']) {
      expect(problems({ add: ['motion-press', owner] })[0], owner).toMatch(new RegExp(`has motion-press beside ${owner}, and both write the transition`));
    }
    expect(problems({ add: ['motion-follow', 'motion-press'] })).toEqual([]);
  });

  it('is refused with a token that a later one overrides, which the tree and the preview would draw differently', () => {
    expect(problems({ add: ['rounded-lg', 'rounded-full'] })[0]).toMatch(/has rounded-lg and a later token that sets the same thing\. Put it in remove/);
    expect(problems({ like: 'cn-tabs-list', add: ['rounded-full'] }).some((problem) => /has rounded-lg and a later token/.test(problem))).toBe(true);
    expect(problems({ add: ['rounded-lg', 'hover:rounded-full'] })).toEqual([]);
  });

  it('is refused when its JSON is not a fragment, and one problem stops every file', () => {
    expect(buildAdditions(repo({ one: '{' })).problems).toHaveLength(1);
    expect(problems({ why: ' ' })[0]).toMatch(/needs a why/);
    expect(problems({ style: {} } as unknown as Partial<Addition>)[0]).toMatch(/^has style, which is none of why, like/);
    expect(problems({ styles: { tokyo: { add: ['flex'] } } } as unknown as Partial<Addition>)[0]).toMatch(/^styles names tokyo/);
    expect(problems({ add: ['flex gap-2'] })[0]).toMatch(/one per entry/);
    expect(problems({ add: ['cn-badge'] })[0]).toMatch(/holds a cn-\* name/);
    const root = repo({ one: { 'cn-one': addition({ add: ['flex'] }) }, two: { 'cn-two': addition({ add: ['pl-2'] }) } });
    expect(appendAdditions(root)).toMatchObject({ written: [], problems: [expect.stringContaining('cn-two')] });
  });

  it('is right as the README shows one', () => {
    const example = JSON.parse(/```json\n([\s\S]*?)```/.exec(read(`${ADDITIONS_DIR}/README.md`))![1]!) as Fragment;
    const built = buildAdditions(repo({ one: example }));
    expect(built.problems).toEqual([]);
    const rule = (style: StyleName) => createStyleMap(built.files.get(styleCssPath(style))!).get(Object.keys(example)[0]!);
    expect(rule('rhea')).toEqual(['rounded-2xl', 'p-[3px]', 'h-8']);
    expect(rule('lyra')).toEqual(['rounded-none', 'p-[3px]', 'h-8']);
    expect(rule('sera')).toEqual(['p-1', 'h-10']);
  });
});
