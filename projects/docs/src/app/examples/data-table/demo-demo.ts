import { Component } from '@angular/core';
import { columns, type Payment } from './columns';
import { DataTable } from './data-table';

@Component({
  selector: 'docs-data-table-demo-demo',
  imports: [DataTable],
  template: `<app-data-table class="w-full" [columns]="columns" [data]="data" />`,
})
export class DataTableDemoDemo {
  protected readonly columns = columns;
  protected readonly data: Payment[] = [
    { id: 'm5gr84i9', amount: 316, status: 'success', email: 'ken99@example.com' },
    { id: '3u1reuv4', amount: 242, status: 'success', email: 'Abe45@example.com' },
    { id: 'derv1ws0', amount: 837, status: 'processing', email: 'Monserrat44@example.com' },
    { id: '5kma53ae', amount: 874, status: 'success', email: 'Silas22@example.com' },
    { id: 'bhqecj4p', amount: 721, status: 'failed', email: 'carmella@example.com' },
  ];
}
