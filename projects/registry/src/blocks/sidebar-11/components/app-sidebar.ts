import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { LucideChevronRight, LucideFile, LucideFolder } from '@lucide/angular';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarRail,
  sidebarMenuButtonVariants,
} from '@/components/ui/sidebar/sidebar';

type TreeItem = string | TreeItem[];

// This is sample data.
const data: { changes: { file: string; state: string }[]; tree: TreeItem[] } = {
  changes: [
    { file: 'README.md', state: 'M' },
    { file: 'api/hello/route.ts', state: 'U' },
    { file: 'app/layout.tsx', state: 'M' },
  ],
  tree: [
    ['app', ['api', ['hello', ['route.ts']], 'page.tsx', 'layout.tsx', ['blog', ['page.tsx']]]],
    ['components', ['ui', 'button.tsx', 'card.tsx'], 'header.tsx', 'footer.tsx'],
    ['lib', ['util.ts']],
    ['public', 'favicon.ico', 'vercel.svg'],
    '.eslintrc.json',
    '.gitignore',
    'next.config.js',
    'tailwind.config.js',
    'package.json',
    'README.md',
  ],
};

interface Node {
  name: string;
  items: TreeItem[];
}

const nodeOf = (item: TreeItem): Node => {
  const [name, ...items] = Array.isArray(item) ? item : [item];
  return { name: name as string, items };
};

// A file is a menu button, a folder a collapsible whose trigger has the look of one. shadcn's
// `Tree` calls itself; here a template does.
@Component({
  selector: 't0-app-sidebar',
  imports: [
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideChevronRight,
    LucideFile,
    LucideFolder,
    NgTemplateOutlet,
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarRail,
  ],
  host: { class: 'contents' },
  template: `
    <ng-template #tree let-item>
      @let node = nodeOf(item);
      @if (!node.items.length) {
        <button
          t0SidebarMenuButton
          [isActive]="node.name === 'button.tsx'"
          class="data-active:bg-transparent"
        >
          <svg lucideFile />
          {{ node.name }}
        </button>
      } @else {
        <li t0SidebarMenuItem>
          <div
            t0Collapsible
            class="group/collapsible [&[data-open]>button>svg:first-child]:rotate-90"
            [defaultOpen]="node.name === 'components' || node.name === 'ui'"
          >
            <button t0CollapsibleTrigger data-sidebar="menu-button" data-size="default" [class]="menuButton">
              <svg lucideChevronRight class="transition-transform" />
              <svg lucideFolder />
              {{ node.name }}
            </button>
            <div t0CollapsiblePanel>
              <ul t0SidebarMenuSub>
                @for (sub of node.items; track $index) {
                  <ng-container [ngTemplateOutlet]="tree" [ngTemplateOutletContext]="{ $implicit: sub }" />
                }
              </ul>
            </div>
          </div>
        </li>
      }
    </ng-template>

    <aside t0Sidebar aria-label="Files">
      <div t0SidebarContent>
        <div t0SidebarGroup>
          <div t0SidebarGroupLabel>Changes</div>
          <div t0SidebarGroupContent>
            <ul t0SidebarMenu>
              @for (item of data.changes; track $index) {
                <li t0SidebarMenuItem>
                  <button t0SidebarMenuButton [attr.aria-label]="item.file + ', changed ' + item.state">
                    <svg lucideFile />
                    {{ item.file }}
                  </button>
                  <div t0SidebarMenuBadge>{{ item.state }}</div>
                </li>
              }
            </ul>
          </div>
        </div>
        <div t0SidebarGroup>
          <div t0SidebarGroupLabel>Files</div>
          <div t0SidebarGroupContent>
            <ul t0SidebarMenu>
              @for (item of data.tree; track $index) {
                <ng-container [ngTemplateOutlet]="tree" [ngTemplateOutletContext]="{ $implicit: item }" />
              }
            </ul>
          </div>
        </div>
      </div>
      <button t0SidebarRail></button>
    </aside>
  `,
})
export class AppSidebar {
  protected readonly data = data;
  protected readonly nodeOf = nodeOf;
  protected readonly menuButton = sidebarMenuButtonVariants();
}
