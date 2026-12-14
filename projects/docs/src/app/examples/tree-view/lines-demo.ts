import { Component } from '@angular/core';
import { Tree, TreeHighlight, TreeItems } from '@/components/ui/tree-view/tree-view';

@Component({
  selector: 'docs-tree-view-lines-demo',
  imports: [Tree, TreeHighlight, TreeItems],
  template: `
    <div
      t0Tree
      lines
      aria-label="Sections of the handbook"
      class="w-full max-w-64"
      [paths]="paths"
      [defaultExpanded]="['Handbook', 'Handbook/Working here']"
      defaultValue="Handbook/Working here/Time off"
    >
      <span t0TreeHighlight></span>
      <div t0TreeItems></div>
    </div>
  `,
})
export class TreeViewLinesDemo {
  protected readonly paths = [
    'Handbook/Working here/Hours',
    'Handbook/Working here/Time off',
    'Handbook/Working here/Travel',
    'Handbook/Security',
    'Handbook/Glossary',
    'Archive/2025',
    'Archive/2024',
  ];
}
