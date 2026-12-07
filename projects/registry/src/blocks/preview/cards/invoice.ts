import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table/table';

const INVOICE_ITEMS = [
  { item: 'Design System License', qty: 1, unitPrice: 499 },
  { item: 'Priority Support', qty: 12, unitPrice: 99 },
  { item: 'Custom Components', qty: 3, unitPrice: 250 },
];

const subtotal = INVOICE_ITEMS.reduce((sum, row) => sum + row.qty * row.unitPrice, 0);
const tax = 0;
const totalDue = subtotal + tax;

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });

@Component({
  selector: 't0-invoice',
  imports: [
    Badge,
    Button,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableHeader,
    TableRow,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Invoice #INV-2847</div>
        <div t0CardDescription>Due March 30, 2026</div>
        <div t0CardAction>
          <span t0Badge variant="secondary">Pending</span>
        </div>
      </div>
      <div t0CardContent>
        <div t0TableContainer>
          <table t0Table aria-label="Invoice #INV-2847">
            <thead t0TableHeader>
              <tr t0TableRow>
                <th t0TableHead>Item</th>
                <th t0TableHead class="text-right">Qty</th>
                <th t0TableHead class="text-right">Rate</th>
                <th t0TableHead class="text-right">Amount</th>
              </tr>
            </thead>
            <tbody t0TableBody>
              @for (row of rows; track row.item) {
                <tr t0TableRow>
                  <td t0TableCell>{{ row.item }}</td>
                  <td t0TableCell class="text-right tabular-nums">{{ row.qty }}</td>
                  <td t0TableCell class="text-right tabular-nums">{{ row.rate }}</td>
                  <td t0TableCell class="text-right tabular-nums">{{ row.amount }}</td>
                </tr>
              }
              <tr t0TableRow>
                <td t0TableCell colspan="3" class="text-right">Subtotal</td>
                <td t0TableCell class="text-right tabular-nums">{{ subtotal }}</td>
              </tr>
              <tr t0TableRow>
                <td t0TableCell colspan="3" class="text-right">Tax</td>
                <td t0TableCell class="text-right tabular-nums">$0.00</td>
              </tr>
              <tr t0TableRow>
                <td t0TableCell colspan="3" class="text-right">Total Due</td>
                <td t0TableCell class="text-right tabular-nums">{{ totalDue }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button variant="outline" size="sm">Download PDF</button>
        <button t0Button size="sm" class="ml-auto" [attr.data-agent-confirm]="confirm">Pay Now</button>
      </div>
    </div>
  `,
})
export class Invoice {
  protected readonly rows = INVOICE_ITEMS.map((row) => ({
    item: row.item,
    qty: row.qty,
    rate: currency.format(row.unitPrice),
    amount: currency.format(row.qty * row.unitPrice),
  }));
  protected readonly subtotal = currency.format(subtotal);
  protected readonly totalDue = currency.format(totalDue);
  protected readonly confirm = `Pays ${this.totalDue} for invoice #INV-2847`;
}
