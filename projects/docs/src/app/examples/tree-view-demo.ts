import { Component } from '@angular/core';
import { LucideFile, LucideFolder, LucideFolderOpen } from '@lucide/angular';
import { Tree, TreeHighlight, TreeItems } from '@/components/ui/tree-view/tree-view';

@Component({
  selector: 'docs-tree-view-demo',
  imports: [LucideFile, LucideFolder, LucideFolderOpen, Tree, TreeHighlight, TreeItems],
  template: `
    <div
      t0Tree
      aria-label="Project files"
      class="w-full max-w-64"
      [paths]="paths"
      [defaultExpanded]="['src', 'src/app']"
      defaultValue="src/app/app.ts"
    >
      <span t0TreeHighlight></span>
      <div t0TreeItems>
        <ng-template let-item let-state="state">
          @if (!state.branch) {
            <svg lucideFile />
          } @else if (state.expanded) {
            <svg lucideFolderOpen />
          } @else {
            <svg lucideFolder />
          }
          <span>{{ item.label }}</span>
        </ng-template>
      </div>
    </div>
  `,
})
export class TreeViewDemo {
  protected readonly paths = [
    'src/app/app.config.ts',
    'src/app/app.routes.ts',
    'src/app/app.ts',
    'src/app/pages/home.ts',
    'src/app/pages/settings.ts',
    'src/index.html',
    'src/main.ts',
    'src/styles.css',
    'public/favicon.ico',
    'angular.json',
    'package.json',
  ];
}
