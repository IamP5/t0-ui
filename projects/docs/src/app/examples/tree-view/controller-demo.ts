import { Component } from '@angular/core';
import { createTreeController, type TreeItemData } from '@ui-sdk/angular/tree';
import { Button } from '@/components/ui/button/button';
import { Tree, TreeHighlight, TreeItems } from '@/components/ui/tree-view/tree-view';

@Component({
  selector: 'docs-tree-view-controller-demo',
  imports: [Button, Tree, TreeHighlight, TreeItems],
  template: `
    <div class="flex w-full max-w-72 flex-col gap-3">
      <div class="flex flex-wrap gap-2">
        <button t0Button variant="outline" size="sm" (click)="tree.expandAll()">Expand all</button>
        <button t0Button variant="outline" size="sm" (click)="tree.collapseAll()">Collapse all</button>
        <button t0Button variant="outline" size="sm" (click)="find()">Find passkeys</button>
      </div>
      <div t0Tree aria-label="Settings" [items]="settings" [controller]="tree">
        <span t0TreeHighlight></span>
        <div t0TreeItems></div>
      </div>
    </div>
  `,
})
export class TreeViewControllerDemo {
  protected readonly tree = createTreeController();

  protected readonly settings: TreeItemData[] = [
    {
      value: 'account',
      label: 'Account',
      children: [
        { value: 'profile', label: 'Profile' },
        {
          value: 'security',
          label: 'Security',
          children: [
            { value: 'password', label: 'Password' },
            { value: 'passkeys', label: 'Passkeys' },
          ],
        },
      ],
    },
    { value: 'team', label: 'Team', children: [{ value: 'members', label: 'Members' }] },
  ];

  protected find() {
    this.tree.setValue('passkeys');
    this.tree.reveal('passkeys');
  }
}
