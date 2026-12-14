import { Component, signal } from '@angular/core';
import type { TreeItemData } from '@ui-sdk/angular/tree';
import { Tree, TreeHighlight, TreeItems } from '@/components/ui/tree-view/tree-view';

@Component({
  selector: 'docs-tree-view-loading-demo',
  imports: [Tree, TreeHighlight, TreeItems],
  template: `
    <div t0Tree aria-label="Tables" class="w-full max-w-64" [items]="tables()" [loadChildren]="load">
      <span t0TreeHighlight></span>
      <div t0TreeItems>
        <ng-template let-item let-state="state">
          <span class="truncate">{{ item.label }}</span>
          @if (state.failed) {
            <span class="ms-auto shrink-0 text-xs">Could not load. Try again</span>
          }
        </ng-template>
      </div>
    </div>
  `,
})
export class TreeViewLoadingDemo {
  protected readonly tables = signal<TreeItemData[]>([
    { value: 'users', label: 'users', children: [] },
    { value: 'orders', label: 'orders', children: [] },
    { value: 'archive', label: 'archive', children: [] },
  ]);

  #failed = false;

  protected readonly load = async (table: string, { signal }: { signal: AbortSignal }) => {
    const columns = await this.fetchColumns(table, signal);
    const children = columns.map((name) => ({ value: table + '.' + name, label: name }));
    this.tables.update((tables) => tables.map((item) => (item.value === table ? { ...item, children } : item)));
  };

  /** Stands in for a request. */
  private async fetchColumns(table: string, signal: AbortSignal): Promise<string[]> {
    await new Promise((resolve) => setTimeout(resolve, 900));
    signal.throwIfAborted();
    if (table === 'archive' && !this.#failed) {
      this.#failed = true;
      throw new Error('The request failed.');
    }
    return ['id', 'created_at', 'updated_at'];
  }
}
