import { Component, signal } from '@angular/core';
import type { TreeAction, TreeItemData } from '@ui-sdk/angular/tree';
import { Tree, TreeHighlight, TreeItems } from '@/components/ui/tree-view/tree-view';

@Component({
  selector: 'docs-tree-view-links-demo',
  imports: [Tree, TreeHighlight, TreeItems],
  template: `
    <nav aria-label="Guide" class="w-full max-w-64">
      <div t0Tree aria-label="Pages of the guide" mode="none" [items]="pages" [current]="current()" (action)="follow($event)">
        <span t0TreeHighlight></span>
        <div t0TreeItems></div>
      </div>
    </nav>
  `,
})
export class TreeViewLinksDemo {
  protected readonly current = signal('theming');

  protected readonly pages: TreeItemData[] = [
    {
      value: 'start',
      label: 'Getting started',
      children: [
        { value: 'install', label: 'Installation', href: '#install' },
        { value: 'theming', label: 'Theming', href: '#theming' },
        { value: 'icons', label: 'Icons', href: '#icons' },
      ],
    },
    { value: 'guides', label: 'Guides', children: [{ value: 'forms', label: 'Forms', href: '#forms' }] },
    { value: 'changelog', label: 'Changelog', href: '#changelog' },
  ];

  // A branch has no page of its own. Pressing it opens it.
  protected follow(action: TreeAction) {
    if (['start', 'guides'].includes(action.value)) return;
    // With one of these keys the browser opens the link in a new tab or window.
    const press = action.event as MouseEvent | undefined;
    if (press?.metaKey || press?.ctrlKey || press?.shiftKey || press?.altKey) return;
    press?.preventDefault();
    this.current.set(action.value);
  }
}
