import { Component } from '@angular/core';
import { OrdersTable } from './components/orders-table';
import { orders } from './components/data';

@Component({
  selector: 't0-data-table-01',
  imports: [OrdersTable],
  host: { class: 'flex min-h-svh w-full justify-center p-4 md:p-10' },
  template: `<t0-orders-table class="w-full max-w-5xl" [data]="orders" />`,
})
export class DataTable01 {
  protected readonly orders = orders;
}
