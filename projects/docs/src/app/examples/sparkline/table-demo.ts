import { Component } from '@angular/core';
import { Sparkline } from '@/components/ui/sparkline/sparkline';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';

@Component({
  selector: 'docs-sparkline-table-demo',
  imports: [Sparkline, Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow],
  template: `
    <div t0TableContainer class="w-full max-w-md">
      <table t0Table>
        <thead t0TableHeader>
          <tr t0TableRow>
            <th t0TableHead>Page</th>
            <th t0TableHead>Last 7 days</th>
            <th t0TableHead class="text-end">Visits</th>
          </tr>
        </thead>
        <tbody t0TableBody>
          @for (page of pages; track page.name) {
            <tr t0TableRow>
              <td t0TableCell class="font-medium">{{ page.name }}</td>
              <td t0TableCell><span t0Sparkline variant="bars" [data]="page.visits" [max]="80" class="h-6 w-20"></span></td>
              <td t0TableCell class="text-end tabular-nums">{{ page.total }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class SparklineTableDemo {
  protected readonly pages = [
    { name: 'Home', visits: [62, 58, 71, 66, 80, 43, 39], total: 419 },
    { name: 'Pricing', visits: [24, 31, 28, 36, 42, 18, 15], total: 194 },
    { name: 'Changelog', visits: [8, 6, 52, 34, 17, 9, 7], total: 133 },
  ];
}
