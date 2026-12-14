import { Component } from '@angular/core';
import type { TreeItemData } from '@ui-sdk/angular/tree';
import { Tree, TreeItems } from '@/components/ui/tree-view/tree-view';

@Component({
  selector: 'docs-tree-view-disabled-demo',
  imports: [Tree, TreeItems],
  template: `
    <div t0Tree aria-label="Regions" class="w-full max-w-64" [items]="items" [defaultExpanded]="['europe']" defaultValue="frankfurt">
      <div t0TreeItems></div>
    </div>
  `,
})
export class TreeViewDisabledDemo {
  protected readonly items: TreeItemData[] = [
    {
      value: 'europe',
      label: 'Europe',
      children: [
        { value: 'frankfurt', label: 'Frankfurt' },
        { value: 'dublin', label: 'Dublin' },
        { value: 'milan', label: 'Milan (full)', disabled: true },
      ],
    },
    { value: 'asia', label: 'Asia (coming soon)', disabled: true, children: [{ value: 'tokyo', label: 'Tokyo' }] },
    { value: 'america', label: 'America', children: [{ value: 'oregon', label: 'Oregon' }] },
  ];
}
