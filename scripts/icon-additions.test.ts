// The rows t0 adds to icon-map.json for files shadcn does not have: the committed map is what the
// fragments of projects/registry/icon-additions say, its counts are those of its rows, every row
// names an icon in all five libraries, and a fragment that names one wrongly is refused.
// Harm when it breaks: an item installed for Tabler draws the wrong icon, or the registry build stops.
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

import {
  ICON_ADDITIONS_DIR,
  ICON_FOLDERS,
  ICON_MAP_PATH,
  NAME_SHAPE,
  REGISTRY_SRC,
  absentNames,
  addedFiles,
  appendIconAdditions,
  buildIconAdditions,
  iconCounts,
  importedIcons,
  lucideTypings,
  shadcnUses,
  type IconFragment,
} from './icon-additions';
import { ICON_LIBRARIES, type IconNames } from './icon-libraries';
import { transformIcons, type IconMap, type IconUse } from './icon-transform';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
interface MapFile extends IconMap {
  readonly icons: Readonly<Record<string, { readonly usedIn: readonly string[] }>>;
  readonly counts: ReturnType<typeof iconCounts>;
}
const readMap = (root = ROOT) => JSON.parse(readFileSync(join(root, ICON_MAP_PATH), 'utf8')) as MapFile;
const map = readMap();
const typings = lucideTypings(ROOT);

describe('the committed icon map', () => {
  it('is what the fragments say. If not, run: pnpm exec tsx scripts/gen-icon-additions.ts', () => {
    const built = buildIconAdditions(ROOT);
    expect(built.problems).toEqual([]);
    expect(readFileSync(join(ROOT, ICON_MAP_PATH), 'utf8') === built.text, `${ICON_MAP_PATH} is current`).toBe(true);
  });

  it('counts its rows', () => {
    const rows = Object.values(map.uses);
    expect(map.counts.uses).toMatchObject({ files: rows.length, icons: rows.flatMap((use) => Object.keys(use.icons)).length });
    expect(map.counts.lucideOnly.files).toBe(Object.keys(map.lucideOnly).length);
    expect(map.counts).toEqual(iconCounts(ROOT, map));
  });

  it("holds a row of every fragment's file behind those of shadcn's", () => {
    const shadcn = Object.keys(shadcnUses(map.uses));
    expect(Object.keys(map.uses)).toEqual([...shadcn, ...[...addedFiles(ROOT)].sort()]);
    for (const file of readdirSync(join(ROOT, ICON_ADDITIONS_DIR)).filter((name) => name.endsWith('.json'))) {
      const fragment = JSON.parse(readFileSync(join(ROOT, ICON_ADDITIONS_DIR, file), 'utf8')) as IconFragment;
      for (const [path, icons] of Object.entries(fragment)) expect([map.uses[path]?.from, Object.keys(map.uses[path]?.icons ?? {})], path).toEqual([`${ICON_ADDITIONS_DIR}/${file}`, Object.keys(icons).sort()]);
    }
  });

  it("gives every icon five names, each in shadcn's shape and in the installed package", () => {
    const wrong = Object.entries(map.uses).flatMap(([file, use]) =>
      Object.entries(use.icons).flatMap(([cls, names]) => {
        if (Object.keys(names).sort().join(' ') !== [...ICON_LIBRARIES].sort().join(' ')) return [`${file}: ${cls} has ${Object.keys(names).join(' ')}`];
        return [...ICON_LIBRARIES.filter((library) => !NAME_SHAPE[library].test(names[library])).map((library) => `${library} ${names[library]}`), ...absentNames(ROOT, names)].map((name) => `${file}: ${cls} has ${name}`);
      }),
    );
    expect(wrong).toEqual([]);
  });

  it('names every Lucide icon a file of the registry imports. If not, write a fragment: projects/registry/icon-additions/README.md', () => {
    const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : [join(dir, name)]));
    const unnamed = ICON_FOLDERS.flatMap((folder) => walk(join(ROOT, REGISTRY_SRC, folder)))
      .filter((path) => path.endsWith('.ts') && !path.endsWith('.spec.ts'))
      .flatMap((path) => {
        const file = relative(join(ROOT, REGISTRY_SRC), path);
        const imported = importedIcons(readFileSync(path, 'utf8'), typings);
        if (!imported || file in map.lucideOnly) return [];
        const use = map.uses[file];
        return use ? imported.filter((cls) => !(cls in use.icons)).map((cls) => `${file}: ${cls}`) : [file];
      });
    expect(unnamed).toEqual([]);
  });
});

describe('a fragment', () => {
  const roots: string[] = [];
  afterEach(() => roots.splice(0).forEach((root) => rmSync(root, { recursive: true, force: true })));

  const names = (tabler: string, hugeicons: string, phosphor: string, remixicon: string) => ({ tabler, hugeicons, phosphor, remixicon });
  const CHECK = names('IconCheck', 'Tick02Icon', 'CheckIcon', 'RiCheckLine');
  const CHEVRON = names('IconChevronDown', 'ArrowDown01Icon', 'CaretDownIcon', 'RiArrowDownSLine');
  const SELECTOR = names('IconSelector', 'UnfoldMoreIcon', 'CaretDownIcon', 'RiArrowDownSLine');
  const FLAG = names('IconFlag', 'Flag01Icon', 'FlagIcon', 'RiFlagLine');
  const use = (file: string, icons: Record<string, IconNames>): IconUse => ({ from: file, icons });
  const USES: Record<string, IconUse> = {
    'ui/accordion/accordion.ts': use('ui/accordion.tsx', { LucideChevronDown: { lucide: 'ChevronDownIcon', ...CHEVRON } }),
    'ui/native-select/native-select.ts': use('ui/native-select.tsx', { LucideChevronDown: { lucide: 'ChevronDownIcon', ...SELECTOR }, LucideX: { lucide: 'XIcon', ...names('IconX', 'Cancel01Icon', 'XIcon', 'RiCloseLine') } }),
    'ui/select/select.ts': use('ui/select.tsx', { LucideChevronDown: { lucide: 'ChevronDownIcon', ...SELECTOR }, LucideCheck: { lucide: 'CheckIcon', ...CHECK } }),
    'ui/toast/toast.ts': use('ui/toast.tsx', { LucideX: { lucide: 'XIcon', ...names('IconX', 'CancelIcon', 'XIcon', 'RiCloseLine') } }),
  };
  const file = (...classes: string[]) => `import { ${classes.join(', ')} } from '@lucide/angular';\n@Component({ imports: [${classes.join(', ')}], template: \`${classes.map((cls) => `<svg l${cls.slice(1)} />`).join('')}\` })\nclass Probe {}\n`;

  /** A repo with the four rows above, the installed packages, the files given, and the fragments. */
  function repo(files: Readonly<Record<string, string>>, fragments: Readonly<Record<string, unknown>>): string {
    const root = mkdtempSync(join(tmpdir(), 't0-icon-additions-'));
    roots.push(root);
    const write = (path: string, text: string) => {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    };
    symlinkSync(join(ROOT, 'node_modules'), join(root, 'node_modules'));
    const lucideOnly = { 'blocks/login-02/index.ts': 'registry/new-york-v4/blocks/login-02' };
    for (const [path, { icons }] of Object.entries(USES)) write(`${REGISTRY_SRC}/${path}`, file(...Object.keys(icons)));
    write(`${REGISTRY_SRC}/blocks/login-02/index.ts`, file('LucideX'));
    for (const [path, text] of Object.entries(files)) write(`${REGISTRY_SRC}/${path}`, text);
    const rows = { icons: { CheckIcon: { usedIn: ['ui'] }, XIcon: { usedIn: ['examples'] } }, uses: USES, lucideOnly };
    write(ICON_MAP_PATH, `${JSON.stringify({ package: '@lucide/angular', counts: iconCounts(root, rows), ...rows }, null, 2)}\n`);
    for (const [name, fragment] of Object.entries(fragments)) write(`${ICON_ADDITIONS_DIR}/${name}.json`, typeof fragment === 'string' ? fragment : JSON.stringify(fragment));
    return root;
  }
  const STEPPER = 'ui/stepper/stepper.ts';
  /** The problems of a fragment for a stepper that imports `classes`, without the path and the file. */
  const problems = (icons: unknown, ...classes: string[]) =>
    buildIconAdditions(repo({ [STEPPER]: file(...classes) }, { stepper: { [STEPPER]: icons } })).problems.map((problem) => problem.replace(`${ICON_ADDITIONS_DIR}/stepper.json: ${STEPPER}: `, ''));

  it("adds rows with five names behind shadcn's, counts them, and is undone by taking the fragment away", () => {
    const block = 'blocks/wizard-01/components/wizard.ts';
    const root = repo({ [STEPPER]: file('LucideFlag', 'LucideCheck'), [block]: file('LucideChevronDown') }, { 'wizard-01': { [block]: { LucideChevronDown: 'same' } }, stepper: { [STEPPER]: { LucideFlag: FLAG, LucideCheck: 'same' } } });
    const before = readFileSync(join(root, ICON_MAP_PATH), 'utf8');
    expect(appendIconAdditions(root)).toMatchObject({ problems: [], written: true });
    const after = readMap(root);
    expect(Object.keys(after)).toEqual(Object.keys(JSON.parse(before) as MapFile));
    expect(Object.keys(after.uses)).toEqual([...Object.keys(USES), block, STEPPER]);
    expect(shadcnUses(after.uses)).toEqual(USES);
    expect(after.uses[STEPPER]).toEqual({ from: `${ICON_ADDITIONS_DIR}/stepper.json`, icons: { LucideCheck: { lucide: 'CheckIcon', ...CHECK }, LucideFlag: { lucide: 'FlagIcon', ...FLAG } } });
    expect(Object.keys(after.uses[STEPPER]!.icons['LucideFlag']!)).toEqual([...ICON_LIBRARIES]);
    expect(after.counts).toEqual({ total: 2, uiAndBlocks: 1, ui: 1, uses: { files: 6, icons: 9, sites: 9 }, lucideOnly: { files: 1, sites: 1 } });
    // What the rows are for: the file in another library.
    expect(transformIcons(readFileSync(join(root, REGISTRY_SRC, STEPPER), 'utf8'), STEPPER, after, { kind: 'library', library: 'hugeicons', root })).toContain(`import { Flag01Icon, Tick02Icon } from '@hugeicons/core-free-icons';`);
    // Again, with nothing changed, and then with the fragments gone.
    expect(appendIconAdditions(root).written).toBe(false);
    rmSync(join(root, ICON_ADDITIONS_DIR), { recursive: true });
    appendIconAdditions(root);
    expect(readFileSync(join(root, ICON_MAP_PATH), 'utf8')).toBe(before);
  });

  it("takes for `same` the names most of shadcn's files have, and asks where none has more", () => {
    const { text } = buildIconAdditions(repo({ [STEPPER]: file('LucideChevronDown') }, { stepper: { [STEPPER]: { LucideChevronDown: 'same' } } }));
    expect((JSON.parse(text) as IconMap).uses[STEPPER]!.icons['LucideChevronDown']).toEqual({ lucide: 'ChevronDownIcon', ...SELECTOR });
    expect(problems({ LucideX: 'same' }, 'LucideX')).toEqual([expect.stringMatching(/different names, none of them most often.*IconX Cancel01Icon XIcon RiCloseLine \(ui\/native-select\/native-select\.ts\); IconX CancelIcon XIcon RiCloseLine \(ui\/toast\/toast\.ts\)/)]);
    expect(problems({ LucideFlag: 'same' }, 'LucideFlag')[0]).toMatch(/no file of shadcn's draws LucideFlag/);
    // A row another fragment added is not shadcn's, so it is not one to take.
    const root = repo({ [STEPPER]: file('LucideFlag'), 'ui/a/a.ts': file('LucideFlag') }, { a: { 'ui/a/a.ts': { LucideFlag: FLAG } }, stepper: { [STEPPER]: { LucideFlag: 'same' } } });
    expect(buildIconAdditions(root).problems).toEqual([expect.stringMatching(/no file of shadcn's draws LucideFlag/)]);
  });

  it('gives a file that draws icons as data alone a row with none', () => {
    const { problems: found, text } = buildIconAdditions(repo({ [STEPPER]: `import { LucideDynamicIcon, type LucideIconInput } from '@lucide/angular';\n` }, { stepper: { [STEPPER]: {} } }));
    expect(found).toEqual([]);
    expect((JSON.parse(text) as IconMap).uses[STEPPER]!.icons).toEqual({});
  });

  it('is refused for a file that has a row, that shadcn ships with Lucide alone, or that is not there', () => {
    const one = (path: string, name: string, files: Record<string, string> = {}) => buildIconAdditions(repo(files, { [name]: { [path]: { LucideX: 'same' } } })).problems;
    expect(one('ui/select/select.ts', 'select')).toEqual([expect.stringMatching(/the map has a row for this file from ui\/select\.tsx of shadcn/)]);
    expect(one('blocks/login-02/index.ts', 'login-02')).toEqual([expect.stringMatching(/shadcn ships with Lucide alone/)]);
    expect(one(STEPPER, 'stepper')).toEqual([expect.stringMatching(/stepper\.ts does not exist/)]);
    expect(one(STEPPER, 'wizard', { [STEPPER]: file('LucideX') })).toEqual([expect.stringMatching(/a fragment has the name of the component or block/)]);
    for (const path of ['ui/stepper/stepper.spec.ts', 'lib/stepper.ts', '../stepper.ts']) expect(one(path, 'stepper'), path).toEqual([expect.stringMatching(/a key is the path of a \.ts file/)]);
    expect(one('examples/stepper-example.ts', 'stepper', { 'examples/stepper-example.ts': `import { LucideX } from '@lucide/angular';` })[0]).toMatch(/none of them most often/);
  });

  it('is refused when its icons are not those the file imports', () => {
    expect(problems({ LucideCheck: 'same', LucideFlag: FLAG }, 'LucideCheck')).toEqual(['the file does not import LucideFlag from @lucide/angular.']);
    expect(problems({ LucideCheck: 'same' }, 'LucideCheck', 'LucideFlag')).toEqual(['the file imports LucideFlag too, which the fragment gives no names.']);
    expect(problems({ LucideLoader2: 'same' }, 'LucideLoader2')).toEqual(['LucideLoader2 is the old name of LucideLoaderCircle. Import and name that one.']);
    expect(buildIconAdditions(repo({ [STEPPER]: 'export {};' }, { stepper: { [STEPPER]: {} } })).problems).toEqual([expect.stringMatching(/imports nothing of @lucide\/angular/)]);
  });

  it('is refused for a name the installed package lacks, in the shape of another library, or missing', () => {
    expect(problems({ LucideFlag: { ...FLAG, tabler: 'IconFlagOfNowhere', remixicon: 'RiFlagOfNowhere' } }, 'LucideFlag')).toEqual(['LucideFlag: the installed package has no tabler IconFlagOfNowhere, no remixicon RiFlagOfNowhere.']);
    expect(problems({ LucideFlag: { ...FLAG, tabler: 'FlagIcon' } }, 'LucideFlag')).toEqual([expect.stringMatching(/FlagIcon is not how the React package of tabler names an icon/)]);
    const { remixicon: _, ...three } = FLAG;
    for (const value of [three, { ...FLAG, lucide: 'FlagIcon' }, { ...FLAG, tabler: 1 }, 'IconFlag', null]) expect(problems({ LucideFlag: value }, 'LucideFlag'), JSON.stringify(value)).toEqual([expect.stringMatching(/LucideFlag must be "same", or an object with one name for each/)]);
  });

  it('stops every row with one problem, and is refused when its JSON is not a fragment', () => {
    const root = repo({ [STEPPER]: file('LucideCheck') }, { stepper: { [STEPPER]: { LucideCheck: 'same' } }, broken: '{' });
    expect(appendIconAdditions(root)).toMatchObject({ written: false, text: '', problems: [expect.stringContaining('broken.json')] });
    expect(buildIconAdditions(repo({}, { stepper: [] })).problems).toEqual([expect.stringMatching(/it must be an object with a path/)]);
    expect(problems(['LucideCheck'], 'LucideCheck')).toEqual([expect.stringMatching(/an object with a class/)]);
  });

  it('is right as the README shows one', () => {
    const example = JSON.parse(/```json\n([\s\S]*?)```/.exec(readFileSync(join(ROOT, ICON_ADDITIONS_DIR, 'README.md'), 'utf8'))![1]!) as IconFragment;
    expect(buildIconAdditions(repo({ [STEPPER]: file('LucideCheck', 'LucideFlag') }, { stepper: example })).problems).toEqual([]);
  });
});
