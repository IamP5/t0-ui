// K3 for table. Property: for every combination of a row's state and a user class, each of the
// nine parts renders on its table element with its role, its data-slot and its classes, the table
// takes its name from the caption, a row keeps the data-state it is given, and a user class wins
// over the class it replaces.
// Harm when it breaks: a row that cannot show it is selected, a part the table's own selectors
// (`[&_tr]:border-b`, `[&>tr]:last:border-b-0`) or an app's `data-slot` selectors no longer find,
// or a user class that cannot restyle a part.
import { attrs, forkPart, swap, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from './table';

const imports = [
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
];

// No part has an input besides `class`. `state` is the attribute an app sets on a row and the
// row's `data-[state=selected]:` class reads. The user class goes on every part at once: each part
// merges it on its own, so crossing the parts with each other would render nothing new.
const axes = {
  state: [undefined, 'selected'],
  userClass: [undefined, 'mt-2 h-12 w-96 border-0 bg-card p-4 text-right text-base'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ state, userClass }: Inputs) => {
  const user = attrs({ class: userClass });
  return `
    <div t0TableContainer ${user}>
      <table t0Table ${user}>
        <caption t0TableCaption ${user}>Recent invoices</caption>
        <thead t0TableHeader ${user}>
          <tr t0TableRow ${user}><th t0TableHead ${user}>Invoice</th></tr>
        </thead>
        <tbody t0TableBody ${user}>
          <tr t0TableRow ${attrs({ 'data-state': state })} ${user}><td t0TableCell ${user}>INV001</td></tr>
        </tbody>
        <tfoot t0TableFooter ${user}>
          <tr t0TableRow ${user}><td t0TableCell ${user}>Total</td></tr>
        </tfoot>
      </table>
    </div>`;
};

// The classes of shadcn's table.tsx with the .cn-table* rules of style-nova.css written inline.
// The row adds the two motion tokens that table.meta.json records under classDifferences.
const BASE = {
  container: 'relative w-full overflow-x-auto',
  table: 'w-full caption-bottom text-sm',
  header: '[&_tr]:border-b',
  body: '[&_tr:last-child]:border-0',
  footer: 'border-t bg-muted/50 font-medium [&>tr]:last:border-b-0',
  row: 'border-b transition-colors duration-motion-effects ease-motion-effects hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted',
  head: 'h-10 px-2 text-start align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pe-0',
  cell: 'p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pe-0',
  caption: 'mt-4 text-sm text-muted-foreground',
} as const;
type Key = keyof typeof BASE;

// What the user class of the axis replaces on each part, and so what must be gone.
const REPLACED: Record<Key, readonly string[]> = {
  container: ['w-full'],
  table: ['w-full', 'text-sm'],
  header: [],
  body: [],
  footer: ['border-t', 'bg-muted/50'],
  row: ['border-b', 'hover:bg-muted/50', 'has-aria-expanded:bg-muted/50', 'data-[state=selected]:bg-muted'],
  head: ['h-10', 'px-2', 'text-start', '[&:has([role=checkbox])]:pe-0'],
  cell: ['p-2', '[&:has([role=checkbox])]:pe-0'],
  caption: ['mt-4', 'text-sm'],
};

const contract = (
  part: string,
  key: Key,
  selector: string,
  slot: string,
  userClass: Inputs['userClass'],
  rest: Pick<PartContract, 'role' | 'name' | 'attributes'> = {},
): PartContract => {
  const base = BASE[key].split(' ');
  return {
    part,
    selector,
    slot,
    ...rest,
    classes: userClass
      ? [...base.filter((token) => !REPLACED[key].includes(token)), ...userClass.split(' ')]
      : base,
    absent: userClass ? REPLACED[key] : [],
  };
};

// The selectors name elements, not data-slot, so a part that loses its data-slot is found and
// reported. The three rows are three contracts, because only the body row takes the state.
const parts = ({ state, userClass }: Inputs): PartContract[] => [
  contract('TableContainer', 'container', 'div:has(> table)', 'table-container', userClass),
  contract('Table', 'table', 'table', 'table', userClass, { role: 'table', name: 'Recent invoices' }),
  contract('TableCaption', 'caption', 'caption', 'table-caption', userClass),
  contract('TableHeader', 'header', 'thead', 'table-header', userClass, { role: 'rowgroup' }),
  contract('TableBody', 'body', 'tbody', 'table-body', userClass, { role: 'rowgroup' }),
  contract('TableFooter', 'footer', 'tfoot', 'table-footer', userClass, { role: 'rowgroup' }),
  contract('TableRow', 'row', 'thead > tr', 'table-row', userClass, {
    role: 'row',
    name: 'Invoice',
    attributes: { 'data-state': null },
  }),
  contract('TableRow', 'row', 'tbody > tr', 'table-row', userClass, {
    role: 'row',
    name: 'INV001',
    attributes: { 'data-state': state ?? null },
  }),
  contract('TableRow', 'row', 'tfoot > tr', 'table-row', userClass, {
    role: 'row',
    name: 'Total',
    attributes: { 'data-state': null },
  }),
  contract('TableHead', 'head', 'th', 'table-head', userClass, { role: 'columnheader', name: 'Invoice' }),
  contract('TableCell', 'cell', 'tbody td', 'table-cell', userClass, { role: 'cell', name: 'INV001' }),
  contract('TableCell', 'cell', 'tfoot td', 'table-cell', userClass, { role: 'cell', name: 'Total' }),
];

describe('Table rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'table', axes, imports, template, parts }));
  });

  it('catches a broken class binding: a TableRow that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(TableRow, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'table',
      axes,
      imports: swap(imports, TableRow, Broken),
      template,
      parts,
    });
    catches(task, result, /TableRow .*lacks the class data-\[state=selected\]:bg-muted/);
  });

  it('catches a broken slot: a TableCell that does not write its data-slot', async ({ task }) => {
    const Broken = forkPart(TableCell, withHost('data-slot', undefined));
    const result = await checkVariants({
      component: 'table',
      axes,
      imports: swap(imports, TableCell, Broken),
      template,
      parts,
    });
    catches(task, result, /TableCell .*data-slot/);
  });

  it('catches a broken selector: a TableHead that no longer matches a th', async ({ task }) => {
    const Broken = forkPart(TableHead, (config) => ({ ...config, selector: 'td[t0TableHead]' }));
    const result = await checkVariants({
      component: 'table',
      axes,
      imports: swap(imports, TableHead, Broken),
      template,
      parts,
    });
    catches(task, result, /TableHead .*data-slot/);
  });
});
