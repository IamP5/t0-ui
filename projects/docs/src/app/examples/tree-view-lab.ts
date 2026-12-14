import { Component, signal } from '@angular/core';
import { LucideFile, LucideFolder, LucideMinus, LucidePlus } from '@lucide/angular';
import type { TreeItemData } from '@ui-sdk/angular/tree';
import { Badge } from '@/components/ui/badge/badge';
import {
  Tree,
  TreeGroup,
  TreeHighlight,
  TreeItem,
  TreeItemCheckbox,
  TreeItemIndicator,
  TreeItemLabel,
  TreeItems,
} from '@/components/ui/tree-view/tree-view';

@Component({
  selector: 'docs-tree-view-lab',
  imports: [
    Badge,
    LucideFile,
    LucideFolder,
    LucideMinus,
    LucidePlus,
    Tree,
    TreeGroup,
    TreeHighlight,
    TreeItem,
    TreeItemCheckbox,
    TreeItemIndicator,
    TreeItemLabel,
    TreeItems,
  ],
  template: `
    <div class="grid w-full max-w-3xl gap-8 sm:grid-cols-2">
      <div t0Tree aria-label="Written by hand" [defaultExpanded]="['library', 'fiction']" defaultValue="dune" lines>
        <span t0TreeHighlight></span>
        <div t0TreeItem value="library">
          <span t0TreeItemLabel>
            <span t0TreeItemIndicator></span>
            <svg lucideFolder />
            <span>Library with a name that is too long for its row</span>
          </span>
          <div t0TreeGroup>
            <div t0TreeItem value="fiction">
              <span t0TreeItemLabel><span t0TreeItemIndicator></span><svg lucideFolder /><span>Fiction</span></span>
              <div t0TreeGroup>
                <div t0TreeItem value="dune">
                  <span t0TreeItemLabel><span t0TreeItemIndicator></span><svg lucideFile /><span>Dune</span></span>
                </div>
                <div t0TreeItem value="emma">
                  <span t0TreeItemLabel><span t0TreeItemIndicator></span><svg lucideFile /><span>Emma</span></span>
                </div>
              </div>
            </div>
            <div t0TreeItem value="atlas">
              <span t0TreeItemLabel><span t0TreeItemIndicator></span><svg lucideFile /><span>Atlas</span></span>
            </div>
          </div>
        </div>
        <div t0TreeItem value="wishlist">
          <span t0TreeItemLabel>
            <span t0TreeItemIndicator></span>
            <span class="min-w-0 flex-1 truncate">Wishlist</span>
            <span t0Badge variant="secondary">12</span>
          </span>
        </div>
      </div>

      <div t0Tree aria-label="Without the highlight" [items]="plain" [(value)]="chosen" [defaultExpanded]="['one']">
        <div t0TreeItems></div>
      </div>

      <div
        t0Tree
        aria-label="Checked rows, own marks and an indent"
        class="[--tree-indent:--spacing(6)]"
        checkable
        [defaultChecked]="['blue']"
        [defaultExpanded]="['colors']"
        defaultValue="green"
      >
        <div t0TreeItem value="colors">
          <span t0TreeItemLabel #colors="t0TreeItemLabel">
            <span t0TreeItemIndicator class="data-expanded:rotate-0">
              @if (colors.state().expanded) {
                <svg lucideMinus />
              } @else {
                <svg lucidePlus />
              }
            </span>
            <span t0TreeItemCheckbox></span>
            <span>Colors</span>
          </span>
          <div t0TreeGroup>
            <div t0TreeItem value="blue">
              <span t0TreeItemLabel><span t0TreeItemIndicator></span><span t0TreeItemCheckbox></span><span>Blue</span></span>
            </div>
            <div t0TreeItem value="green">
              <span t0TreeItemLabel><span t0TreeItemIndicator></span><span t0TreeItemCheckbox></span><span>Green</span></span>
            </div>
            <div t0TreeItem value="gone" disabled>
              <span t0TreeItemLabel><span t0TreeItemIndicator></span><span t0TreeItemCheckbox></span><span>Sold out</span></span>
            </div>
          </div>
        </div>
      </div>

      <div t0Tree aria-label="Whole tree disabled" disabled [items]="locked" [defaultExpanded]="['vault']" defaultValue="key">
        <span t0TreeHighlight></span>
        <div t0TreeItems></div>
      </div>
    </div>
  `,
})
export class TreeViewLab {
  protected readonly chosen = signal<string | null>('two');

  protected readonly plain: TreeItemData[] = [
    { value: 'one', label: 'First branch', children: [{ value: 'two', label: 'Chosen leaf' }, { value: 'three', label: 'Other leaf' }] },
    { value: 'empty', label: 'Empty branch', children: [] },
  ];

  protected readonly locked: TreeItemData[] = [{ value: 'vault', label: 'Vault', children: [{ value: 'key', label: 'Key' }] }];
}
