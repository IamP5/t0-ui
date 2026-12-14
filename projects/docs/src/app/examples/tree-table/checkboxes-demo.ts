import { Component, computed, signal } from '@angular/core';
import { createTreeCollection, toggleTreeChecked, treeCheckedStates } from '@ui-sdk/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { TableBody, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle, type TreeTableItem } from '@/components/ui/tree-table/tree-table';

interface Right extends TreeTableItem {
  name: string;
  scope: string;
  children?: readonly Right[];
}

@Component({
  selector: 'docs-tree-table-checkboxes-demo',
  imports: [Checkbox, TableBody, TableContainer, TableHead, TableHeader, TableRow, TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle],
  template: `
    <div t0TableContainer class="max-w-md">
      <table t0TreeTable class="table-fixed" #table="t0TreeTable" aria-label="Rights of the key" [items]="rights" [defaultExpanded]="['projects']">
        <thead t0TableHeader>
          <tr t0TableRow>
            <th t0TableHead>Right</th>
            <th t0TableHead class="w-2/5">Scope</th>
          </tr>
        </thead>
        <tbody t0TableBody>
          @for (row of table.rows(); track row.item.value) {
            <tr t0TreeTableRow [value]="row.item.value" [present]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
              <td t0TreeTableCell>
                <span class="flex items-center gap-2">
                  <span t0TreeTableToggle class="me-0"></span>
                  <button
                    t0Checkbox
                    [attr.aria-label]="'Allow ' + row.item.name"
                    [checked]="state()(row.item.value)"
                    (checkedChange)="toggle(row.item.value)"
                  ></button>
                  {{ row.item.name }}
                </span>
              </td>
              <td t0TreeTableCell class="text-muted-foreground">{{ row.item.scope }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class TreeTableCheckboxesDemo {
  protected readonly rights: readonly Right[] = [
    {
      value: 'projects',
      name: 'Projects',
      scope: 'All',
      children: [
        { value: 'projects:read', name: 'Read', scope: 'All' },
        { value: 'projects:write', name: 'Edit', scope: 'Own' },
        { value: 'projects:delete', name: 'Delete', scope: 'Own' },
      ],
    },
    {
      value: 'members',
      name: 'Members',
      scope: 'Team',
      children: [
        { value: 'members:read', name: 'See', scope: 'Team' },
        { value: 'members:invite', name: 'Invite', scope: 'Team' },
      ],
    },
    { value: 'billing', name: 'Billing', scope: 'Team' },
  ];

  /** The checked rights that have no rights inside them. */
  protected readonly checked = signal<string[]>(['projects:read', 'billing']);

  readonly #tree = createTreeCollection(
    this.rights.flatMap((right) => [
      { key: right.value, parent: null },
      ...(right.children ?? []).map((child) => ({ key: child.value, parent: right.value })),
    ]),
  );
  protected readonly state = computed(() => treeCheckedStates(this.#tree, this.checked()));

  protected toggle(right: string) {
    this.checked.update((checked) => toggleTreeChecked(this.#tree, checked, right));
  }
}
