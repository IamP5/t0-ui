import { Component } from '@angular/core';
import type { TreeItemData } from '@ui-sdk/angular/tree';
import { Tree, TreeItems } from '@/components/ui/tree-view/tree-view';

@Component({
  selector: 'docs-tree-view-checkboxes-demo',
  imports: [Tree, TreeItems],
  template: `
    <div
      t0Tree
      aria-label="Permissions"
      class="w-full max-w-64"
      [items]="items"
      checkable
      mode="none"
      [defaultChecked]="['read', 'comment']"
      [defaultExpanded]="['content', 'people']"
    >
      <div t0TreeItems></div>
    </div>
  `,
})
export class TreeViewCheckboxesDemo {
  protected readonly items: TreeItemData[] = [
    {
      value: 'content',
      label: 'Content',
      children: [
        { value: 'read', label: 'Read' },
        { value: 'comment', label: 'Comment' },
        { value: 'publish', label: 'Publish' },
      ],
    },
    {
      value: 'people',
      label: 'People',
      children: [
        { value: 'invite', label: 'Invite' },
        { value: 'remove', label: 'Remove' },
      ],
    },
    { value: 'billing', label: 'Billing' },
  ];
}
