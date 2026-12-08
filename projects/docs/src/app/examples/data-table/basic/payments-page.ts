import { Component } from '@angular/core';
import { columns, type Payment } from './columns';
import { DataTable } from './data-table';
import { payments } from './payments';

@Component({
  imports: [DataTable],
  template: `
    <div class="container mx-auto py-10">
      <app-data-table [columns]="columns" [data]="data" />
    </div>
  `,
})
export class PaymentsPage {
  protected readonly columns = columns;
  // Fetch data from your API here.
  protected readonly data: Payment[] = payments;
}
