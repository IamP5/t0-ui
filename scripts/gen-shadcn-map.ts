// Writes projects/registry/shadcn-map.json: the 62 components of shadcn's ui-sdk base, each with
// the names its React file exports, the keys of its cva variants, and the rule kinds that apply.
// `scripts/verify.ts` reads the map to say which shadcn part each local part stands in for.
//
// It is run once, from a clone of shadcn-ui/ui. The map is then data in this repo, and the
// orchestrator edits it by hand if the plan changes. To regenerate:
//   pnpm exec tsx scripts/gen-shadcn-map.ts --clone <path to apps/v4> [--units <units.json>]
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const MAP_PATH = 'projects/registry/shadcn-map.json';
const UI = 'registry/bases/ui-sdk/ui';
const KINDS = ['K1', 'K2', 'K3', 'K4'] as const;
export type Kind = (typeof KINDS)[number];

export interface ShadcnComponent {
  /** Every value the React file exports: parts, cva functions, hooks. Types are left out. */
  readonly exports: readonly string[];
  /** cva function name to axis to value keys. */
  readonly variants: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;
  /** The rule kinds a port of this component must carry. */
  readonly rules: readonly Kind[];
}

export interface ShadcnMap {
  readonly source: string;
  readonly components: Readonly<Record<string, ShadcnComponent>>;
}

const nameOf = (name: ts.PropertyName) => (ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : name.getText());

/** The exported values and cva variant keys of one React component file. */
export function readReactFile(path: string, text: string): Pick<ShadcnComponent, 'exports' | 'variants'> {
  return readModule(path, text, ts.ScriptKind.TSX);
}

/** The exported values of a module and the variant keys of the cva functions among them. */
export function readModule(path: string, text: string, kind: ts.ScriptKind = ts.ScriptKind.TS): Pick<ShadcnComponent, 'exports' | 'variants'> {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, kind);
  const exported: string[] = [];
  const types = new Set<string>();
  const variants: Record<string, Record<string, string[]>> = {};
  const isExported = (node: ts.Node) =>
    ts.canHaveModifiers(node) && (ts.getModifiers(node) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);

  for (const statement of source.statements) {
    if (ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement)) types.add(statement.name.text);
    if ((ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)) && statement.name && isExported(statement))
      exported.push(statement.name.text);
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (!ts.isIdentifier(declaration.name)) continue;
        if (isExported(statement)) exported.push(declaration.name.text);
        const init = declaration.initializer;
        if (!init || !ts.isCallExpression(init) || init.expression.getText() !== 'cva') continue;
        const axes: Record<string, string[]> = {};
        const config = init.arguments[1];
        if (config && ts.isObjectLiteralExpression(config)) {
          for (const member of config.properties) {
            if (!ts.isPropertyAssignment(member) || nameOf(member.name) !== 'variants') continue;
            if (!ts.isObjectLiteralExpression(member.initializer)) continue;
            for (const axis of member.initializer.properties) {
              if (!ts.isPropertyAssignment(axis) || !ts.isObjectLiteralExpression(axis.initializer)) continue;
              axes[nameOf(axis.name)] = axis.initializer.properties.flatMap((value) =>
                value.name ? [nameOf(value.name)] : [],
              );
            }
          }
        }
        variants[declaration.name.text] = axes;
      }
    }
    if (ts.isExportDeclaration(statement) && statement.exportClause && ts.isNamedExports(statement.exportClause)) {
      for (const element of statement.exportClause.elements) {
        if (!statement.isTypeOnly && !element.isTypeOnly) exported.push(element.name.text);
      }
    }
  }
  const names = [...new Set(exported)].filter((name) => !types.has(name));
  return {
    exports: names,
    // Only the cva functions a user can reach. A private one is an implementation detail.
    variants: Object.fromEntries(Object.entries(variants).filter(([name]) => names.includes(name))),
  };
}

function main(): number {
  const args = process.argv.slice(2);
  const flag = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const clone = flag('--clone');
  const units = flag('--units') ?? join(ROOT, '.audit/shadcn-port/units.json');
  if (!clone) {
    // A runner that calls every scripts/gen-*.ts must not fail here: the map is already data.
    if (existsSync(join(ROOT, MAP_PATH))) {
      console.log(`kept ${MAP_PATH}: it is generated once. Pass --clone <path to shadcn-ui/ui apps/v4> to regenerate it.`);
      return 0;
    }
    console.log(`${MAP_PATH} does not exist. Give --clone <path to shadcn-ui/ui apps/v4>.`);
    return 2;
  }
  if (!existsSync(join(clone, UI))) {
    console.log(`${clone} does not hold ${UI}/.`);
    return 2;
  }
  if (!existsSync(units)) {
    console.log(`${units} does not exist. It lists the rule kinds of each ui unit. Give --units <path>.`);
    return 2;
  }
  const rules = new Map<string, Kind[]>();
  const listed = JSON.parse(readFileSync(units, 'utf8')) as { units?: { id: string; rules?: string[] }[] } | { id: string; rules?: string[] }[];
  for (const unit of Array.isArray(listed) ? listed : (listed.units ?? [])) {
    if (unit.id.startsWith('ui-')) rules.set(unit.id.slice(3), KINDS.filter((kind) => unit.rules?.includes(kind)));
  }

  let commit = 'unknown commit';
  try {
    commit = execFileSync('git', ['-C', clone, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    // Not a git checkout. The map still records where it came from.
  }
  const components: Record<string, ShadcnComponent> = {};
  for (const file of readdirSync(join(clone, UI)).sort()) {
    if (!file.endsWith('.tsx')) continue;
    const name = file.slice(0, -'.tsx'.length);
    const kinds = rules.get(name);
    if (!kinds) {
      console.log(`${units} has no unit ui-${name}, so its rule kinds are unknown.`);
      return 1;
    }
    components[name] = { ...readReactFile(file, readFileSync(join(clone, UI, file), 'utf8')), rules: kinds };
  }
  const map: ShadcnMap = { source: `shadcn-ui/ui at ${commit}, apps/v4/${UI}`, components };
  writeFileSync(join(ROOT, MAP_PATH), `${JSON.stringify(map, null, 2)}\n`);
  const parts = Object.values(components).reduce((sum, component) => sum + component.exports.length, 0);
  console.log(`wrote ${MAP_PATH}: ${Object.keys(components).length} components, ${parts} exports, from ${map.source}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
