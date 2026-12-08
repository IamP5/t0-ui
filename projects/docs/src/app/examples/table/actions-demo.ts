import { Component } from '@angular/core';
import { LucideEllipsis } from '@lucide/angular';
import { PopupLazy } from '@/lib/popup';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';

@Component({
  selector: 'docs-table-actions-demo',
  imports: [
    Menu,
    MenuContent,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
    LucideEllipsis,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableHeader,
    TableRow,
  ],
  template: `
    <div t0TableContainer>
      <table t0Table>
        <thead t0TableHeader>
          <tr t0TableRow>
            <th t0TableHead>Product</th>
            <th t0TableHead>Price</th>
            <th t0TableHead class="text-right">Actions</th>
          </tr>
        </thead>
        <tbody t0TableBody>
          @for (product of products; track product.name) {
            <tr t0TableRow>
              <td t0TableCell class="font-medium">{{ product.name }}</td>
              <td t0TableCell>{{ product.price }}</td>
              <td t0TableCell class="text-right">
                <ng-container t0Menu>
                  <button t0MenuTrigger variant="ghost" size="icon" class="size-8" [attr.aria-label]="'Open menu for ' + product.name">
                    <svg lucideEllipsis />
                  </button>
                  <div t0MenuContent align="end">
                    <ng-container *t0PopupLazy>
                      <div t0MenuItem value="edit">Edit</div>
                      <div t0MenuItem value="duplicate">Duplicate</div>
                      <div t0MenuSeparator></div>
                      <div t0MenuItem value="delete" variant="destructive" data-agent-confirm="Deletes the product">Delete</div>
                    </ng-container>
                  </div>
                </ng-container>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class TableActionsDemo {
  protected readonly products = [
    { name: 'Wireless Mouse', price: '$29.99' },
    { name: 'Mechanical Keyboard', price: '$129.99' },
    { name: 'USB-C Hub', price: '$49.99' },
  ];
}
