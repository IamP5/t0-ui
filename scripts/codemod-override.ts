// Rewrites every `cn(own…, this.userClass())` of a registry part to `override(own, this.userClass())`,
// so that the class a consumer passes wins as it does on shadcn's site. `override` is in
// projects/registry/src/lib/utils.ts. A second run changes nothing.
//
//   pnpm exec tsx scripts/codemod-override.ts            rewrite projects/registry/src/ui
//   pnpm exec tsx scripts/codemod-override.ts --check    exit 1 when a call is left to rewrite
//
// The chart part is left out: another change owns it. A call the codemod cannot rewrite is printed.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const UI = 'projects/registry/src/ui';
const LEFT_OUT = new Set(['chart']);
const CLASS_INPUT = /class(Name)?$/i;

export interface Rewritten {
  readonly text: string;
  readonly calls: number;
  /** `line: why` of each call that takes a consumer's class and was left as it is. */
  readonly left: readonly string[];
}

/** The class inputs of a part: the names of the members a consumer's class arrives in. */
function classInputs(node: ts.ClassDeclaration): Set<string> {
  const found = new Set<string>();
  for (const member of node.members) {
    if (!ts.isPropertyDeclaration(member) || !member.initializer || !ts.isCallExpression(member.initializer)) continue;
    if (!/^(input|model)(\.required)?$/.test(member.initializer.expression.getText())) continue;
    const alias = /alias:\s*'([^']+)'/.exec(member.initializer.getText())?.[1];
    if (CLASS_INPUT.test(alias ?? member.name.getText())) found.add(member.name.getText());
  }
  return found;
}

export function rewrite(path: string, text: string): Rewritten {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const edits: { start: number; end: number; text: string }[] = [];
  let calls = 0;
  const left: string[] = [];
  const lineOf = (node: ts.Node) => source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
  for (const statement of source.statements) {
    if (!ts.isClassDeclaration(statement)) continue;
    const inputs = classInputs(statement);
    const consumer = (node: ts.Expression) =>
      ts.isCallExpression(node) && node.arguments.length === 0 && ts.isPropertyAccessExpression(node.expression) && node.expression.expression.kind === ts.SyntaxKind.ThisKeyword && inputs.has(node.expression.name.text);
    const visit = (node: ts.Node): void => {
      if (ts.isCallExpression(node) && node.expression.getText() === 'cn' && node.arguments.some(consumer)) {
        const own = node.arguments.slice(0, -1);
        if (!consumer(node.arguments.at(-1)!) || own.some(consumer)) left.push(`${lineOf(node)}: the consumer's class is not the one last argument`);
        else if (own.length > 0) {
          calls++;
          // The smallest edits, so the call keeps its line breaks.
          edits.push({ start: node.expression.getStart(), end: node.expression.end, text: 'override' });
          const [from, to] = [own[0]!.getStart(), own.at(-1)!.end];
          if (own.length > 1 && !text.slice(node.getStart(), node.end).includes('\n')) {
            edits.push({ start: from, end: from, text: 'cn(' });
            edits.push({ start: to, end: to, text: ')' });
          } else if (own.length > 1) {
            // One argument a line, as the call was written, and one level deeper.
            const indent = /[ \t]*$/.exec(text.slice(0, from))![0];
            const lines = own.map((argument) => `${indent}  ${argument.getText().replaceAll('\n', '\n  ')},`);
            edits.push({ start: from, end: to, text: `cn(\n${lines.join('\n')}\n${indent})` });
          }
          return;
        }
      }
      node.forEachChild(visit);
    };
    statement.forEachChild(visit);
  }
  let out = text;
  for (const edit of edits.sort((a, b) => b.start - a.start)) out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
  if (edits.length > 0) {
    const after = ts.createSourceFile(path, out, ts.ScriptTarget.Latest, true);
    let uses = false;
    const visit = (node: ts.Node): void => {
      if (ts.isCallExpression(node) && node.expression.getText() === 'cn') uses = true;
      node.forEachChild(visit);
    };
    after.statements.filter((statement) => !ts.isImportDeclaration(statement)).forEach(visit);
    out = out.replace(/import \{([^}]*)\} from '@\/lib\/utils';/, (_, names: string) => {
      const kept = names.split(',').map((name) => name.trim()).filter((name) => name && name !== 'override' && (name !== 'cn' || uses));
      return `import { ${[...kept, 'override'].sort().join(', ')} } from '@/lib/utils';`;
    });
  }
  return { text: out, calls, left };
}

function main(): number {
  const check = process.argv.includes('--check');
  let [calls, files, problems] = [0, 0, 0];
  for (const folder of readdirSync(join(ROOT, UI), { withFileTypes: true })) {
    if (!folder.isDirectory() || LEFT_OUT.has(folder.name)) continue;
    for (const file of readdirSync(join(ROOT, UI, folder.name))) {
      if (!file.endsWith('.ts') || /\.(spec|test|d)\.ts$/.test(file)) continue;
      const path = `${UI}/${folder.name}/${file}`;
      const text = readFileSync(join(ROOT, path), 'utf8');
      const result = rewrite(path, text);
      for (const line of result.left) console.log(`${path}:${line}`);
      problems += result.left.length;
      if (result.calls === 0) continue;
      calls += result.calls;
      files++;
      if (check) console.log(`${path}: ${result.calls} ${result.calls === 1 ? 'call' : 'calls'} of cn() take a consumer's class`);
      else writeFileSync(join(ROOT, path), result.text);
    }
  }
  console.log(`codemod-override: ${check ? 'found' : 'rewrote'} ${calls} calls in ${files} files, left ${problems}.`);
  return (check && calls > 0) || problems > 0 ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
