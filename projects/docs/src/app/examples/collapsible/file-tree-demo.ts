import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { LucideChevronRight, LucideFile, LucideFolder } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card/card';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs/tabs';

type FileTreeItem = { name: string } | { name: string; items: FileTreeItem[] };

@Component({
  selector: 'docs-collapsible-file-tree-demo',
  imports: [
    Button,
    Card,
    CardContent,
    CardHeader,
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideChevronRight,
    LucideFile,
    LucideFolder,
    NgTemplateOutlet,
    Tabs,
    TabsList,
    TabsTab,
  ],
  template: `
    <ng-template #tree let-items>
      @for (item of items; track item.name) {
        @if (item.items) {
          <div t0Collapsible>
            <button
              t0CollapsibleTrigger
              variant="ghost"
              size="sm"
              class="group w-full justify-start transition-none hover:bg-accent hover:text-accent-foreground dark:hover:bg-muted/50"
            >
              <svg lucideChevronRight class="transition-transform group-data-open/button:rotate-90" />
              <svg lucideFolder />
              {{ item.name }}
            </button>
            <div t0CollapsiblePanel class="mt-1 ml-5">
              <div class="flex flex-col gap-1">
                <ng-container *ngTemplateOutlet="tree; context: { $implicit: item.items }" />
              </div>
            </div>
          </div>
        } @else {
          <button t0Button variant="link" size="sm" class="w-full justify-start gap-2 text-foreground">
            <svg lucideFile />
            <span>{{ item.name }}</span>
          </button>
        }
      }
    </ng-template>

    <div t0Card size="sm" class="mx-auto w-full max-w-[16rem] gap-2">
      <div t0CardHeader>
        <div t0Tabs defaultValue="explorer">
          <div t0TabsList class="w-full" aria-label="Sidebar view">
            <button t0TabsTab value="explorer">Explorer</button>
            <button t0TabsTab value="settings">Outline</button>
          </div>
        </div>
      </div>
      <div t0CardContent>
        <div class="flex flex-col gap-1">
          <ng-container *ngTemplateOutlet="tree; context: { $implicit: fileTree }" />
        </div>
      </div>
    </div>
  `,
})
export class CollapsibleFileTreeDemo {
  protected readonly fileTree: FileTreeItem[] = [
    {
      name: 'components',
      items: [
        {
          name: 'ui',
          items: [
            { name: 'button.tsx' },
            { name: 'card.tsx' },
            { name: 'dialog.tsx' },
            { name: 'input.tsx' },
            { name: 'select.tsx' },
            { name: 'table.tsx' },
          ],
        },
        { name: 'login-form.tsx' },
        { name: 'register-form.tsx' },
      ],
    },
    {
      name: 'lib',
      items: [{ name: 'utils.ts' }, { name: 'cn.ts' }, { name: 'api.ts' }],
    },
    {
      name: 'hooks',
      items: [{ name: 'use-media-query.ts' }, { name: 'use-debounce.ts' }, { name: 'use-local-storage.ts' }],
    },
    {
      name: 'types',
      items: [{ name: 'index.d.ts' }, { name: 'api.d.ts' }],
    },
    {
      name: 'public',
      items: [{ name: 'favicon.ico' }, { name: 'logo.svg' }, { name: 'images' }],
    },
    { name: 'app.tsx' },
    { name: 'layout.tsx' },
    { name: 'globals.css' },
    { name: 'package.json' },
    { name: 'tsconfig.json' },
    { name: 'README.md' },
    { name: '.gitignore' },
  ];
}
