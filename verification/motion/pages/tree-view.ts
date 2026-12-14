import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { createTreeController } from '@ui-sdk/angular/tree';
import { Tree, TreeGroup, TreeHighlight, TreeItem, TreeItemCheckbox, TreeItemIndicator, TreeItemLabel, TreeItems } from '@/components/ui/tree-view/tree-view';

@Component({
  selector: 'app-root',
  imports: [Tree, TreeGroup, TreeHighlight, TreeItem, TreeItemCheckbox, TreeItemIndicator, TreeItemLabel, TreeItems],
  template: `
    <div class="flex flex-col items-start gap-8 p-10">
      <button id="before">Before</button>
      <div t0Tree id="tree" class="w-64" aria-label="Files" [(value)]="value" [(expanded)]="expanded" [controller]="controller">
        <span id="pill" t0TreeHighlight></span>
        <div t0TreeItem value="docs" id="docs">
          <span t0TreeItemLabel id="docs-row"><span t0TreeItemIndicator id="docs-arrow"></span><span>docs</span></span>
          <div t0TreeGroup id="docs-group">
            <div t0TreeItem value="docs/a" id="docs-a"><span t0TreeItemLabel id="docs-a-row"><span t0TreeItemIndicator></span><span>a.md</span></span></div>
            <div t0TreeItem value="docs/b" id="docs-b"><span t0TreeItemLabel id="docs-b-row"><span t0TreeItemIndicator></span><span>b.md</span></span></div>
          </div>
        </div>
        <div t0TreeItem value="src" id="src">
          <span t0TreeItemLabel id="src-row"><span t0TreeItemIndicator id="src-arrow"></span><span>src</span></span>
          <div t0TreeGroup id="src-group">
            <div t0TreeItem value="src/app" id="app">
              <span t0TreeItemLabel id="app-row"><span t0TreeItemIndicator></span><span>app</span></span>
              <div t0TreeGroup id="app-group">
                <div t0TreeItem value="src/app/main" id="main"><span t0TreeItemLabel id="main-row"><span t0TreeItemIndicator></span><span>main.ts</span></span></div>
              </div>
            </div>
          </div>
        </div>
        <div t0TreeItem value="readme" id="readme"><span t0TreeItemLabel id="readme-row"><span t0TreeItemIndicator></span><span>README.md</span></span></div>
      </div>
      <div t0Tree id="data" class="w-64" aria-label="Data" [paths]="['a/b.ts', 'a/c.ts', 'd.ts']"><div t0TreeItems></div></div>
      <div t0Tree class="w-64" aria-label="Rights" checkable mode="none" [defaultChecked]="['a']" [defaultExpanded]="['all']">
        <div t0TreeItem value="all" id="all">
          <span t0TreeItemLabel><span t0TreeItemIndicator></span><span t0TreeItemCheckbox></span><span>all</span></span>
          <div t0TreeGroup>
            <div t0TreeItem value="a"><span t0TreeItemLabel><span t0TreeItemIndicator></span><span t0TreeItemCheckbox></span><span>a</span></span></div>
            <div t0TreeItem value="b" id="part-b"><span t0TreeItemLabel><span t0TreeItemIndicator></span><span t0TreeItemCheckbox></span><span>b</span></span></div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class App {
  readonly value = signal<string | null>('src/app');
  readonly expanded = signal<string[]>(['src']);
  readonly controller = createTreeController();

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
