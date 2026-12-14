import { Component, signal } from '@angular/core';
import type { TreeItemData } from '@ui-sdk/angular/tree';
import { Tree, TreeItems } from '@/components/ui/tree-view/tree-view';

@Component({
  selector: 'docs-tree-view-multiple-demo',
  imports: [Tree, TreeItems],
  template: `
    <div class="flex w-full max-w-64 flex-col gap-3">
      <div
        t0Tree
        aria-label="Mail folders"
        [items]="items"
        mode="multiple"
        [(value)]="selected"
        [expandOnPress]="false"
        [defaultExpanded]="['inbox', 'projects']"
      >
        <div t0TreeItems></div>
      </div>
      <p class="text-sm text-muted-foreground">{{ selected().length }} selected</p>
    </div>
  `,
})
export class TreeViewMultipleDemo {
  protected readonly selected = signal(['updates', 'website']);

  protected readonly items: TreeItemData[] = [
    {
      value: 'inbox',
      label: 'Inbox',
      children: [
        { value: 'updates', label: 'Updates' },
        { value: 'forums', label: 'Forums' },
      ],
    },
    {
      value: 'projects',
      label: 'Projects',
      children: [
        { value: 'website', label: 'Website' },
        { value: 'mobile', label: 'Mobile app' },
      ],
    },
    { value: 'archive', label: 'Archive' },
  ];
}
