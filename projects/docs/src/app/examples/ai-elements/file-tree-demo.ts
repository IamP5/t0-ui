import { NgTemplateOutlet } from '@angular/common';
import { Component, signal } from '@angular/core';
import { LucideChevronRight, LucideFile, LucideFolder } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';

type FileNode =
  | { type: 'file'; name: string; path: string }
  | { type: 'folder'; name: string; path: string; children: FileNode[] };

const files: FileNode[] = [
  {
    type: 'folder',
    name: 'app',
    path: 'app',
    children: [
      { type: 'file', name: 'layout.tsx', path: 'app/layout.tsx' },
      { type: 'file', name: 'page.tsx', path: 'app/page.tsx' },
    ],
  },
  {
    type: 'folder',
    name: 'components',
    path: 'components',
    children: [
      {
        type: 'folder',
        name: 'ui',
        path: 'components/ui',
        children: [
          {
            type: 'file',
            name: 'button.tsx',
            path: 'components/ui/button.tsx',
          },
        ],
      },
      {
        type: 'file',
        name: 'login-form.tsx',
        path: 'components/login-form.tsx',
      },
    ],
  },
];

@Component({
  selector: 'docs-ai-elements-file-tree-demo',
  imports: [
    Button,
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideChevronRight,
    LucideFile,
    LucideFolder,
    NgTemplateOutlet,
  ],
  template: `
    <ng-template #tree let-nodes>
      @for (node of asNodes(nodes); track node.path) {
        @switch (node.type) {
          @case ('folder') {
            <div t0Collapsible defaultOpen>
              <button
                t0CollapsibleTrigger
                variant="ghost"
                size="sm"
                class="w-full justify-start font-normal aria-expanded:bg-transparent aria-expanded:hover:bg-muted dark:aria-expanded:hover:bg-muted/50"
              >
                <svg lucideChevronRight class="transition-transform group-data-open/button:rotate-90" />
                <svg lucideFolder />
                {{ node.name }}
              </button>
              <div t0CollapsiblePanel>
                <div class="ml-4 flex flex-col">
                  <ng-container *ngTemplateOutlet="tree; context: { $implicit: childrenOf(node) }" />
                </div>
              </div>
            </div>
          }
          @case ('file') {
            <button
              t0Button
              variant="ghost"
              size="sm"
              class="w-full justify-start font-normal"
              [class.bg-accent]="selected() === node.path"
              [class.text-accent-foreground]="selected() === node.path"
              [attr.aria-current]="selected() === node.path ? 'true' : null"
              (action)="selected.set(node.path)"
            >
              <svg lucideFile />
              {{ node.name }}
            </button>
          }
        }
      }
    </ng-template>

    <div class="flex w-full max-w-xs flex-col py-6 text-sm">
      <ng-container *ngTemplateOutlet="tree; context: { $implicit: files }" />
    </div>
  `,
})
export class AiElementsFileTreeDemo {
  protected readonly files = files;
  protected readonly selected = signal('components/ui/button.tsx');

  protected asNodes(nodes: FileNode[]): FileNode[] {
    return nodes;
  }

  protected childrenOf(node: FileNode): FileNode[] {
    return node.type === 'folder' ? node.children : [];
  }
}
