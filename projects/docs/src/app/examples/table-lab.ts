import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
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
} from '@/components/ui/table/table';

@Component({
  selector: 'docs-table-lab',
  imports: [
    Button,
    Checkbox,
    Table,
    TableBody,
    TableCaption,
    TableCell,
    TableContainer,
    TableFooter,
    TableHead,
    TableHeader,
    TableRow,
  ],
  template: `
    <div class="flex flex-col gap-10">
      <div t0TableContainer>
        <table t0Table>
          <caption t0TableCaption>
            Rows you can select. A selected row keeps its tint.
          </caption>
          <thead t0TableHeader>
            <tr t0TableRow>
              <th t0TableHead><span class="sr-only">Selected</span></th>
              <th t0TableHead>Member</th>
              <th t0TableHead>Role</th>
              <th t0TableHead class="text-right">Seats</th>
            </tr>
          </thead>
          <tbody t0TableBody>
            @for (member of members; track member.name) {
              <tr t0TableRow [attr.data-state]="selected().has(member.name) ? 'selected' : null">
                <td t0TableCell>
                  <button
                    t0Checkbox
                    [attr.aria-label]="'Select ' + member.name"
                    [checked]="selected().has(member.name)"
                    (checkedChange)="select(member.name, $event)"
                  ></button>
                </td>
                <td t0TableCell class="font-medium">{{ member.name }}</td>
                <td t0TableCell>{{ member.role }}</td>
                <td t0TableCell class="text-right">{{ member.seats }}</td>
              </tr>
            }
          </tbody>
          <tfoot t0TableFooter>
            <tr t0TableRow>
              <td t0TableCell colspan="3">Selected</td>
              <td t0TableCell class="text-right">{{ selected().size }}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div t0TableContainer>
        <table t0Table aria-label="Deployments">
          <thead t0TableHeader>
            <tr t0TableRow>
              <th t0TableHead>Deployment</th>
              <th t0TableHead>State</th>
              <th t0TableHead class="text-right">Log</th>
            </tr>
          </thead>
          <tbody t0TableBody>
            @for (deployment of deployments; track deployment.id) {
              <tr t0TableRow>
                <td t0TableCell class="font-medium">{{ deployment.id }}</td>
                <td t0TableCell>{{ deployment.state }}</td>
                <td t0TableCell class="text-right">
                  <button
                    t0Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    [attr.aria-expanded]="expanded() === deployment.id"
                    (action)="expanded.set(expanded() === deployment.id ? null : deployment.id)"
                  >
                    Log of {{ deployment.id }}
                  </button>
                </td>
              </tr>
              @if (expanded() === deployment.id) {
                <tr t0TableRow>
                  <td t0TableCell colspan="3" class="whitespace-normal text-muted-foreground">
                    {{ deployment.log }}
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <div t0TableContainer class="max-w-xs rounded-lg border">
        <table t0Table aria-label="Wide columns in a narrow container">
          <thead t0TableHeader>
            <tr t0TableRow>
              <th t0TableHead>Region</th>
              <th t0TableHead>Requests per minute</th>
              <th t0TableHead>Median response time</th>
              <th t0TableHead>Slowest response time</th>
            </tr>
          </thead>
          <tbody t0TableBody>
            <tr t0TableRow>
              <td t0TableCell>Frankfurt</td>
              <td t0TableCell>1,204</td>
              <td t0TableCell>38 ms</td>
              <td t0TableCell>412 ms</td>
            </tr>
            <tr t0TableRow>
              <td t0TableCell>Singapore</td>
              <td t0TableCell>873</td>
              <td t0TableCell>51 ms</td>
              <td t0TableCell>633 ms</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class TableLab {
  protected readonly members = [
    { name: 'Ada Lovelace', role: 'Owner', seats: 4 },
    { name: 'Grace Hopper', role: 'Admin', seats: 2 },
    { name: 'Alan Turing', role: 'Member', seats: 1 },
  ];
  protected readonly deployments = [
    { id: 'dpl-41', state: 'Ready', log: 'Built in 42 seconds. All 318 tests passed.' },
    { id: 'dpl-42', state: 'Failed', log: 'The build stopped at the type check: 2 errors in checkout.ts.' },
  ];

  protected readonly selected = signal<ReadonlySet<string>>(new Set(['Grace Hopper']));
  protected readonly expanded = signal<string | null>('dpl-42');

  protected select(name: string, checked: boolean | string): void {
    const next = new Set(this.selected());
    if (checked === true) next.add(name);
    else next.delete(name);
    this.selected.set(next);
  }
}
