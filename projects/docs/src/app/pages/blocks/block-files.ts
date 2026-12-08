// The files a block ships, read from the registry source as text. No generator writes them into
// the docs app, so the build's text loader does: each file is its own chunk, fetched when the code
// view first opens. The set is found the way scripts/registry-manifest.ts finds it, by following the
// imports from the block's index.ts.

export interface BlockFile {
  /** Where the CLI puts the file, as the registry item's `target` says without its `@`: `components/preview/index.ts`. */
  readonly target: string;
  readonly text: string;
}

export interface FileTreeNode {
  readonly name: string;
  /** The `target` of a file. A folder has none. */
  readonly path?: string;
  readonly children?: readonly FileTreeNode[];
}

/** Reads one file by its path under projects/registry/src/blocks, with no extension. */
export type ReadSource = (path: string) => Promise<string>;

// esbuild bundles every .ts file this pattern can name, which is the blocks folder.
export const readBlockSource: ReadSource = (path) =>
  (import(`../../../../../registry/src/blocks/${path}.ts`, { with: { loader: 'text' } }) as Promise<{ default: string }>).then(
    (module) => module.default,
  );

const IMPORT = /(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"]+)['"]/g;

/** The paths under the blocks folder that the file at `path` imports: its neighbours and the shared block files. */
export function blockImports(path: string, text: string): string[] {
  const folder = path.split('/').slice(0, -1);
  const found: string[] = [];
  for (const [, specifier] of text.matchAll(IMPORT)) {
    const shared = /^@\/blocks\/([a-z0-9-]+)$/.exec(specifier);
    if (shared) found.push(shared[1]);
    if (specifier.startsWith('./')) found.push([...folder, specifier.slice(2)].join('/'));
  }
  return found;
}

/** `index.ts` of the block and every file it reaches, sorted by target. */
export async function loadBlockFiles(name: string, read: ReadSource = readBlockSource): Promise<BlockFile[]> {
  const texts = new Map<string, Promise<string>>();
  const visit = async (path: string): Promise<void> => {
    if (texts.has(path)) return;
    const text = read(path);
    texts.set(path, text);
    await Promise.all(blockImports(path, await text).map(visit));
  };
  await visit(`${name}/index`);
  const files = await Promise.all([...texts].map(async ([path, text]) => ({ target: `components/${path}.ts`, text: await text })));
  return files.sort((a, b) => (a.target < b.target ? -1 : 1));
}

/** The entry file of a block, which the code view opens on. */
export const entryTarget = (name: string) => `components/${name}/index.ts`;

interface Folder {
  readonly folders: Map<string, Folder>;
  readonly files: { readonly name: string; readonly path: string }[];
}

/** Upstream's createFileTreeForRegistryItemFiles, with the folders of each level before its files. */
export function fileTree(targets: readonly string[]): FileTreeNode[] {
  const root: Folder = { folders: new Map(), files: [] };
  for (const target of targets) {
    const parts = target.split('/');
    let folder = root;
    for (const part of parts.slice(0, -1)) {
      if (!folder.folders.has(part)) folder.folders.set(part, { folders: new Map(), files: [] });
      folder = folder.folders.get(part)!;
    }
    folder.files.push({ name: parts.at(-1)!, path: target });
  }
  const nodes = (folder: Folder): FileTreeNode[] => [
    ...[...folder.folders].sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, child]) => ({ name, children: nodes(child) })),
    ...folder.files.sort((a, b) => (a.name < b.name ? -1 : 1)),
  ];
  return nodes(root);
}
