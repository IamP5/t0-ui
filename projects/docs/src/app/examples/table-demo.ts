import { Component } from '@angular/core';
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
  selector: 'docs-table-demo',
  imports: [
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
    <div t0TableContainer>
      <table t0Table>
        <caption t0TableCaption>
          A list of your recent invoices.
        </caption>
        <thead t0TableHeader>
          <tr t0TableRow>
            <th t0TableHead class="w-[100px]">Invoice</th>
            <th t0TableHead>Status</th>
            <th t0TableHead>Method</th>
            <th t0TableHead class="text-right">Amount</th>
          </tr>
        </thead>
        <tbody t0TableBody>
          @for (invoice of invoices; track invoice.invoice) {
            <tr t0TableRow>
              <td t0TableCell class="font-medium">{{ invoice.invoice }}</td>
              <td t0TableCell>{{ invoice.paymentStatus }}</td>
              <td t0TableCell>{{ invoice.paymentMethod }}</td>
              <td t0TableCell class="text-right">{{ invoice.totalAmount }}</td>
            </tr>
          }
        </tbody>
        <tfoot t0TableFooter>
          <tr t0TableRow>
            <td t0TableCell colspan="3">Total</td>
            <td t0TableCell class="text-right">$2,500.00</td>
          </tr>
        </tfoot>
      </table>
    </div>
  `,
})
export class TableDemo {
  protected readonly invoices = [
    { invoice: 'INV001', paymentStatus: 'Paid', totalAmount: '$250.00', paymentMethod: 'Credit Card' },
    { invoice: 'INV002', paymentStatus: 'Pending', totalAmount: '$150.00', paymentMethod: 'PayPal' },
    { invoice: 'INV003', paymentStatus: 'Unpaid', totalAmount: '$350.00', paymentMethod: 'Bank Transfer' },
    { invoice: 'INV004', paymentStatus: 'Paid', totalAmount: '$450.00', paymentMethod: 'Credit Card' },
    { invoice: 'INV005', paymentStatus: 'Paid', totalAmount: '$550.00', paymentMethod: 'PayPal' },
    { invoice: 'INV006', paymentStatus: 'Pending', totalAmount: '$200.00', paymentMethod: 'Bank Transfer' },
    { invoice: 'INV007', paymentStatus: 'Unpaid', totalAmount: '$300.00', paymentMethod: 'Credit Card' },
  ];
}
