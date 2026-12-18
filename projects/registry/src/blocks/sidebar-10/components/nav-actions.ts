import { Component } from '@angular/core';
import {
  LucideArrowDown,
  LucideArrowUp,
  LucideBell,
  LucideChartLine,
  LucideCopy,
  LucideCornerUpLeft,
  LucideCornerUpRight,
  LucideDynamicIcon,
  LucideEllipsis,
  LucideFileText,
  LucideGalleryVerticalEnd,
  LucideLink,
  LucideSettings2,
  LucideStar,
  LucideTrash,
  LucideTrash2,
} from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar/sidebar';
import { PopupLazy } from '@/lib/popup';

const data = [
  [
    { label: 'Customize Page', icon: LucideSettings2 },
    { label: 'Turn into wiki', icon: LucideFileText },
  ],
  [
    { label: 'Copy Link', icon: LucideLink },
    { label: 'Duplicate', icon: LucideCopy },
    { label: 'Move to', icon: LucideCornerUpRight },
    { label: 'Move to Trash', icon: LucideTrash2 },
  ],
  [
    { label: 'Undo', icon: LucideCornerUpLeft },
    { label: 'View analytics', icon: LucideChartLine },
    { label: 'Version History', icon: LucideGalleryVerticalEnd },
    { label: 'Show delete pages', icon: LucideTrash },
    { label: 'Notifications', icon: LucideBell },
  ],
  [
    { label: 'Import', icon: LucideArrowUp },
    { label: 'Export', icon: LucideArrowDown },
  ],
];

// The popover opens once the page is drawn, as shadcn's does in an effect after mount.
@Component({
  selector: 't0-nav-actions',
  imports: [
    Button,
    LucideDynamicIcon,
    LucideEllipsis,
    LucideStar,
    Popover,
    PopoverContent,
    PopoverTrigger,
    PopupLazy,
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
  ],
  host: { class: 'contents' },
  template: `
    <div class="flex items-center gap-2 text-sm">
      <div class="hidden font-medium text-muted-foreground md:inline-block">Edit Oct 08</div>
      <button t0Button variant="ghost" size="icon" class="h-7 w-7" aria-label="Star">
        <svg lucideStar />
      </button>
      <ng-container t0Popover presentation="auto" [defaultOpen]="true">
        <button
          t0PopoverTrigger
          variant="ghost"
          size="icon"
          class="h-7 w-7 data-open:bg-accent"
          aria-label="Page actions"
        >
          <svg lucideEllipsis />
        </button>
        <div t0PopoverContent class="w-56 overflow-hidden rounded-lg p-0" align="end">
          <ng-container *t0PopupLazy>
            <div t0Sidebar collapsible="none" class="bg-transparent">
              <div t0SidebarContent>
                @for (group of data; track $index) {
                  <div t0SidebarGroup class="border-b last:border-none">
                    <div t0SidebarGroupContent class="gap-0">
                      <ul t0SidebarMenu>
                        @for (item of group; track item.label) {
                          <li t0SidebarMenuItem>
                            <button t0SidebarMenuButton>
                              <svg [lucideIcon]="item.icon" /> <span>{{ item.label }}</span>
                            </button>
                          </li>
                        }
                      </ul>
                    </div>
                  </div>
                }
              </div>
            </div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class NavActions {
  protected readonly data = data;
}
