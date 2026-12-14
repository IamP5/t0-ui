import { Component, signal } from '@angular/core';
import { TableBody, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle, type TreeTableItem } from '@/components/ui/tree-table/tree-table';

interface Bucket extends TreeTableItem {
  name: string;
  size: string;
  children?: readonly Bucket[];
}

@Component({
  selector: 'docs-tree-table-loading-demo',
  imports: [TableBody, TableContainer, TableHead, TableHeader, TableRow, TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle],
  template: `
    <div t0TableContainer class="max-w-md">
      <table t0TreeTable class="table-fixed" #table="t0TreeTable" aria-label="Buckets" [items]="buckets()" (expandedChange)="load($event)">
        <thead t0TableHeader>
          <tr t0TableRow>
            <th t0TableHead>Bucket</th>
            <th t0TableHead class="w-24 text-end">Size</th>
          </tr>
        </thead>
        <tbody t0TableBody>
          @for (row of table.rows(); track row.item.value) {
            <tr
              t0TreeTableRow
              [value]="row.item.value"
              [loading]="loading().includes(row.item.value)"
              [present]="row.present"
              [presenceEnter]="row.added"
              (exited)="row.done()"
            >
              <td t0TreeTableCell><span t0TreeTableToggle></span>{{ row.item.name }}</td>
              <td t0TreeTableCell class="text-end tabular-nums">{{ row.item.size }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class TreeTableLoadingDemo {
  protected readonly buckets = signal<readonly Bucket[]>([
    { value: 'assets', name: 'assets', size: '12 GB', children: [] },
    { value: 'backups', name: 'backups', size: '86 GB', children: [] },
    { value: 'logs', name: 'logs', size: '3 GB', children: [] },
  ]);
  protected readonly loading = signal<readonly string[]>([]);

  /** Loads what is in each open bucket that is still empty. */
  protected load(expanded: readonly string[]) {
    for (const { value, children } of this.buckets()) {
      if (expanded.includes(value) && !children?.length && !this.loading().includes(value)) void this.loadBucket(value);
    }
  }

  private async loadBucket(bucket: string) {
    this.loading.update((loading) => [...loading, bucket]);
    const children = await this.fetchFolders(bucket);
    this.buckets.update((buckets) => buckets.map((item) => (item.value === bucket ? { ...item, children } : item)));
    this.loading.update((loading) => loading.filter((item) => item !== bucket));
  }

  /** Stands in for a request. */
  private async fetchFolders(bucket: string): Promise<Bucket[]> {
    await new Promise((resolve) => setTimeout(resolve, 900));
    return ['2024', '2025', '2026'].map((year) => ({ value: bucket + '/' + year, name: year, size: '1 GB' }));
  }
}
