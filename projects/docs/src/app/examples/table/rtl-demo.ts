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
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  caption: string;
  invoice: string;
  status: string;
  method: string;
  amount: string;
  paid: string;
  pending: string;
  unpaid: string;
  creditCard: string;
  paypal: string;
  bankTransfer: string;
  total: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      caption: 'A list of your recent invoices.',
      invoice: 'Invoice',
      status: 'Status',
      method: 'Method',
      amount: 'Amount',
      paid: 'Paid',
      pending: 'Pending',
      unpaid: 'Unpaid',
      creditCard: 'Credit Card',
      paypal: 'PayPal',
      bankTransfer: 'Bank Transfer',
      total: 'Total',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      caption: 'قائمة بفواتيرك الأخيرة.',
      invoice: 'الفاتورة',
      status: 'الحالة',
      method: 'الطريقة',
      amount: 'المبلغ',
      paid: 'مدفوع',
      pending: 'قيد الانتظار',
      unpaid: 'غير مدفوع',
      creditCard: 'بطاقة ائتمانية',
      paypal: 'PayPal',
      bankTransfer: 'تحويل بنكي',
      total: 'المجموع',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      caption: 'רשימת החשבוניות האחרונות שלך.',
      invoice: 'חשבונית',
      status: 'סטטוס',
      method: 'שיטה',
      amount: 'סכום',
      paid: 'שולם',
      pending: 'ממתין',
      unpaid: 'לא שולם',
      creditCard: 'כרטיס אשראי',
      paypal: 'PayPal',
      bankTransfer: 'העברה בנקאית',
      total: 'סה"כ',
    },
  },
};

type Status = 'paid' | 'pending' | 'unpaid';
type Method = 'creditCard' | 'paypal' | 'bankTransfer';

@Component({
  selector: 'docs-table-rtl-demo',
  imports: [Table, TableBody, TableCaption, TableCell, TableContainer, TableFooter, TableHead, TableHeader, TableRow],
  template: `
    <div t0TableContainer [attr.dir]="dir()">
      <table t0Table>
        <caption t0TableCaption>
          {{ t().caption }}
        </caption>
        <thead t0TableHeader>
          <tr t0TableRow>
            <th t0TableHead class="w-[100px]">{{ t().invoice }}</th>
            <th t0TableHead>{{ t().status }}</th>
            <th t0TableHead>{{ t().method }}</th>
            <th t0TableHead class="text-right">{{ t().amount }}</th>
          </tr>
        </thead>
        <tbody t0TableBody>
          @for (invoice of invoices; track invoice.invoice) {
            <tr t0TableRow>
              <td t0TableCell class="font-medium">{{ invoice.invoice }}</td>
              <td t0TableCell>{{ t()[invoice.paymentStatus] }}</td>
              <td t0TableCell>{{ t()[invoice.paymentMethod] }}</td>
              <td t0TableCell class="text-right">{{ invoice.totalAmount }}</td>
            </tr>
          }
        </tbody>
        <tfoot t0TableFooter>
          <tr t0TableRow>
            <td t0TableCell colspan="3">{{ t().total }}</td>
            <td t0TableCell class="text-right">$2,500.00</td>
          </tr>
        </tfoot>
      </table>
    </div>
  `,
})
export class TableRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;

  protected readonly invoices: readonly { invoice: string; paymentStatus: Status; totalAmount: string; paymentMethod: Method }[] = [
    { invoice: 'INV001', paymentStatus: 'paid', totalAmount: '$250.00', paymentMethod: 'creditCard' },
    { invoice: 'INV002', paymentStatus: 'pending', totalAmount: '$150.00', paymentMethod: 'paypal' },
    { invoice: 'INV003', paymentStatus: 'unpaid', totalAmount: '$350.00', paymentMethod: 'bankTransfer' },
    { invoice: 'INV004', paymentStatus: 'paid', totalAmount: '$450.00', paymentMethod: 'creditCard' },
    { invoice: 'INV005', paymentStatus: 'paid', totalAmount: '$550.00', paymentMethod: 'paypal' },
    { invoice: 'INV006', paymentStatus: 'pending', totalAmount: '$200.00', paymentMethod: 'bankTransfer' },
    { invoice: 'INV007', paymentStatus: 'unpaid', totalAmount: '$300.00', paymentMethod: 'creditCard' },
  ];
}
