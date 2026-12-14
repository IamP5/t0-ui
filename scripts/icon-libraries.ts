// shadcn's five icon libraries as t0 draws them. Lucide is `@lucide/angular`, one component per
// icon. The other four have no Angular binding here: each is a package of icon data, and
// projects/registry/src/lib/icon.ts draws that data. This file says where the data of a name is:
// shadcn names an icon as the React package of its library exports it (`IconSelector`,
// `UnfoldMoreIcon`, `CaretUpDownIcon`, `RiArrowUpDownLine`), and the data package holds it as a
// file. projects/registry/icon-map.json holds the names, per use: see scripts/gen-icon-map.ts.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** The libraries in the order of shadcn's `IconPlaceholder` props. */
export const ICON_LIBRARIES = ['lucide', 'tabler', 'hugeicons', 'phosphor', 'remixicon'] as const;
export type IconLibrary = (typeof ICON_LIBRARIES)[number];
/** The libraries lib/icon.ts draws. */
export const DATA_LIBRARIES = ['tabler', 'hugeicons', 'phosphor', 'remixicon'] as const;
export type DataLibrary = (typeof DATA_LIBRARIES)[number];
export const isDataLibrary = (name: string): name is DataLibrary => (DATA_LIBRARIES as readonly string[]).includes(name);

/** The npm package that holds a library's icons. shadcn installs the React package of each instead. */
export const ICON_PACKAGES: Readonly<Record<IconLibrary, string>> = {
  lucide: '@lucide/angular',
  tabler: '@tabler/icons',
  hugeicons: '@hugeicons/core-free-icons',
  phosphor: '@phosphor-icons/core',
  remixicon: 'remixicon',
};

/** One name of each library for one icon a file draws. */
export type IconNames = Readonly<Record<IconLibrary, string>>;

export interface IconSource {
  /** What a file imports the icon from. */
  readonly specifier: string;
  /** The file under node_modules that holds it. */
  readonly file: string;
  /** `named` is an export of the specifier, an array of nodes. `text` is an SVG file, read as text. */
  readonly kind: 'named' | 'text';
}

const pascal = (file: string) =>
  file
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

const indexes = new Map<string, Map<string, IconSource>>();

/** Every icon of a library's package by shadcn's name for it. Reads the package's folders once. */
function indexOf(root: string, library: DataLibrary): Map<string, IconSource> {
  const key = `${root}\n${library}`;
  const made = indexes.get(key);
  if (made) return made;
  const index = new Map<string, IconSource>();
  const pkg = join(root, 'node_modules', ICON_PACKAGES[library]);
  const svgs = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((file) => file.endsWith('.svg')) : []);
  if (library === 'tabler') {
    // @tabler/icons-react: IconSelector is outline/selector.svg, and IconCircleCheckFilled is filled/circle-check.svg.
    for (const [folder, suffix] of [['outline', ''], ['filled', 'Filled']] as const)
      for (const file of svgs(join(pkg, 'icons', folder)))
        index.set(`Icon${pascal(file.slice(0, -4))}${suffix}`, { specifier: `@tabler/icons/${folder}/${file}`, file: join(pkg, 'icons', folder, file), kind: 'text' });
  } else if (library === 'phosphor') {
    // @phosphor-icons/react: CaretUpDownIcon draws the regular weight unless a weight is asked, and
    // shadcn asks none. Its files are outlines, so an icon that is a solid shape has the name of its
    // file in the filled weight: StarFillIcon is fill/star-fill.svg. The React package has no such export.
    const weight = (folder: string) => (file: string): IconSource => ({ specifier: `@phosphor-icons/core/${folder}/${file}`, file: join(pkg, 'assets', folder, file), kind: 'text' });
    const [regular, fill] = [weight('regular'), weight('fill')];
    for (const file of svgs(join(pkg, 'assets/fill'))) index.set(`${pascal(file.slice(0, -4))}Icon`, fill(file));
    for (const file of svgs(join(pkg, 'assets/regular'))) index.set(`${pascal(file.slice(0, -4))}Icon`, regular(file));
    // An icon the library renamed keeps its old name as an alias: ActivityIcon is pulse.svg. The package's own list says which.
    const listed = readFileSync(join(pkg, 'dist/index.mjs'), 'utf8');
    for (const [, name, alias] of listed.matchAll(/name:\s*"([a-z0-9-]+)",\s*pascal_name:\s*"\w+",\s*alias:\s*\{\s*name:\s*"[a-z0-9-]+",\s*pascal_name:\s*"(\w+)"/g))
      if (existsSync(join(pkg, 'assets/regular', `${name}.svg`)) && !index.has(`${alias}Icon`)) index.set(`${alias}Icon`, regular(`${name}.svg`));
  } else if (library === 'remixicon') {
    // @remixicon/react: RiArrowUpDownLine is icons/Arrows/arrow-up-down-line.svg. The folder is the icon's category.
    for (const category of readdirSync(join(pkg, 'icons')).filter((entry) => statSync(join(pkg, 'icons', entry)).isDirectory()))
      for (const file of svgs(join(pkg, 'icons', category)))
        index.set(`Ri${pascal(file.slice(0, -4))}`, { specifier: `remixicon/icons/${category}/${file}`, file: join(pkg, 'icons', category, file), kind: 'text' });
  } else {
    // @hugeicons/core-free-icons has one file per icon, and its index exports the file under each
    // name the icon has: `export { default as Edit01Icon, default as EditIcon } from './Edit01Icon.js'`.
    const exported = readFileSync(join(pkg, 'dist/esm/index.js'), 'utf8');
    for (const [, names, file] of exported.matchAll(/export\s*\{([^}]*)\}\s*from\s*'\.\/(\w+\.js)'/g))
      for (const [, name] of names!.matchAll(/default as (\w+)/g)) index.set(name!, { specifier: ICON_PACKAGES.hugeicons, file: join(pkg, 'dist/esm', file!), kind: 'named' });
  }
  indexes.set(key, index);
  return index;
}

/** Where the installed package of `library` holds the icon shadcn calls `name`, or undefined when it has none. */
export const iconSource = (root: string, library: DataLibrary, name: string): IconSource | undefined => indexOf(root, library).get(name);

/** The data of an icon as lib/icon.ts draws it: the text of an SVG file, or the nodes Hugeicons exports. */
export type IconData = string | readonly (readonly [string, Readonly<Record<string, string | number>>])[];

/** Reads the data of an icon from its package. A Hugeicons file is one array literal, assigned to a const. */
export function readIconData(source: IconSource): IconData {
  const text = readFileSync(source.file, 'utf8');
  if (source.kind === 'text') return text.trim();
  const literal = /=\s*(?:\/\*[^*]*\*\/\s*)?(\[[\s\S]*\]);/.exec(text);
  if (!literal) throw new Error(`${source.file} is not one array of nodes.`);
  // The file is data of an installed package, written as a JavaScript literal with unquoted keys.
  return new Function(`return ${literal[1]};`)() as IconData;
}

export const packageVersion = (root: string, name: string): string => (JSON.parse(readFileSync(join(root, 'node_modules', name, 'package.json'), 'utf8')) as { version: string }).version;
