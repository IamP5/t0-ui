import { Component } from '@angular/core';
import { columns, type Payment } from './columns';
import { DataTable } from './data-table';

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
  protected readonly data: Payment[] = [
    {
      id: '728ed52f',
      amount: 100,
      status: 'pending',
      email: 'm@example.com',
    },
    {
      id: '489e1d42',
      amount: 125,
      status: 'processing',
      email: 'example@gmail.com',
    },
  ];
}
