import { Component, signal } from '@angular/core';
import { LucideEllipsis, LucideFolder, LucideHouse, LucideInbox, LucidePlus, LucideSettings } from '@lucide/angular';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuHighlight,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  sidebarMenuButtonVariants,
} from '@/components/ui/sidebar/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

// Each sidebar sits in a box with a transform, which makes the box the frame of the fixed panel.
// Each trigger takes an `aria-label`, because several triggers named "Toggle Sidebar" are too many
// for an agent. Control+B toggles every sidebar, as it would on a page with several.
@Component({
  selector: 'docs-sidebar-lab',
  imports: [
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideEllipsis,
    LucideFolder,
    LucideHouse,
    LucideInbox,
    LucidePlus,
    LucideSettings,
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupAction,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarInput,
    SidebarInset,
    SidebarMenu,
    SidebarMenuAction,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuHighlight,
    SidebarMenuItem,
    SidebarMenuSkeleton,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarProvider,
    SidebarRail,
    SidebarSeparator,
    SidebarTrigger,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  template: `
    <div class="flex flex-col gap-8 p-6">
      <div class="relative h-[44rem] overflow-hidden rounded-lg border [transform:translateZ(0)]">
        <div t0SidebarProvider #floating="t0SidebarProvider" class="h-full min-h-0">
          <main t0SidebarInset>
            <header class="flex h-12 items-center gap-2 px-4">
              <button t0SidebarTrigger aria-label="Toggle the floating panel"></button>
              <span class="text-sm">Right, floating, collapses to icons: {{ floating.state().state }}</span>
            </header>
          </main>
          <aside
            t0Sidebar
            side="right"
            variant="floating"
            collapsible="icon"
            aria-label="Floating navigation"
            containerClass="h-full"
          >
            <div t0SidebarHeader>
              <input t0SidebarInput aria-label="Search the docs" placeholder="Search the docs..." />
            </div>
            <div t0SidebarContent>
              <div t0SidebarGroup>
                <div t0SidebarGroupLabel>Menu buttons</div>
                <button t0SidebarGroupAction aria-label="Add project"><svg lucidePlus /></button>
                <div t0SidebarGroupContent>
                  <ul t0SidebarMenu>
                    <li t0SidebarMenuItem>
                      <ng-container
                        t0Tooltip
                        [disabled]="floating.state().state === 'expanded' || floating.state().isMobile"
                      >
                        <a t0SidebarMenuButton t0TooltipTrigger href="#">
                          <svg lucideHouse />
                          <span>Home with a tooltip</span>
                        </a>
                        <div t0TooltipContent side="left" align="center">Home</div>
                      </ng-container>
                    </li>
                    <li t0SidebarMenuItem>
                      <a t0SidebarMenuButton href="#" isActive>
                        <svg lucideInbox />
                        <span>Active inbox</span>
                      </a>
                      <div t0SidebarMenuBadge>24</div>
                    </li>
                    <li t0SidebarMenuItem>
                      <a t0SidebarMenuButton href="#" variant="outline">
                        <svg lucideFolder />
                        <span>Outline</span>
                      </a>
                      <button t0SidebarMenuAction aria-label="Always shown action"><svg lucideEllipsis /></button>
                    </li>
                    <li t0SidebarMenuItem>
                      <a t0SidebarMenuButton href="#" size="sm">
                        <svg lucideFolder />
                        <span>Small</span>
                      </a>
                      <button t0SidebarMenuAction showOnHover aria-label="Action on hover"><svg lucideEllipsis /></button>
                    </li>
                    <li t0SidebarMenuItem>
                      <a t0SidebarMenuButton href="#" size="lg">
                        <svg lucideFolder />
                        <span>Large</span>
                      </a>
                      <div t0SidebarMenuBadge>3</div>
                    </li>
                    <li t0SidebarMenuItem>
                      <button t0SidebarMenuButton disabled>
                        <svg lucideSettings />
                        <span>Disabled</span>
                      </button>
                    </li>
                    <li t0SidebarMenuItem>
                      <div t0Collapsible defaultOpen>
                        <button t0CollapsibleTrigger data-sidebar="menu-button" data-size="default" [class]="menuButton()">
                          <svg lucideFolder />
                          <span>Sub menu</span>
                        </button>
                        <div t0CollapsiblePanel>
                          <ul t0SidebarMenuSub>
                            <li t0SidebarMenuSubItem>
                              <a t0SidebarMenuSubButton href="#" isActive><span>Tokens</span></a>
                            </li>
                            <li t0SidebarMenuSubItem>
                              <a t0SidebarMenuSubButton href="#" size="sm"><span>Icons</span></a>
                            </li>
                            <li t0SidebarMenuSubItem>
                              <button t0SidebarMenuSubButton disabled><span>Archive</span></button>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </li>
                  </ul>
                </div>
              </div>
              <div t0SidebarSeparator></div>
              <div t0SidebarGroup>
                <div t0SidebarGroupLabel>Loading</div>
                <ul t0SidebarMenu>
                  <li t0SidebarMenuItem><div t0SidebarMenuSkeleton showIcon></div></li>
                  <li t0SidebarMenuItem><div t0SidebarMenuSkeleton showIcon></div></li>
                  <li t0SidebarMenuItem><div t0SidebarMenuSkeleton></div></li>
                </ul>
              </div>
            </div>
            <div t0SidebarFooter><span class="truncate px-2 text-xs">Footer</span></div>
            <button t0SidebarRail></button>
          </aside>
        </div>
      </div>

      <div class="relative h-64 overflow-hidden rounded-lg border [transform:translateZ(0)]">
        <div t0SidebarProvider #inset="t0SidebarProvider" [defaultOpen]="false" class="h-full min-h-0">
          <aside t0Sidebar variant="inset" aria-label="Inset navigation" containerClass="h-full">
            <div t0SidebarContent>
              <div t0SidebarGroup>
                <div t0SidebarGroupLabel>Workspace</div>
                <ul t0SidebarMenu>
                  <li t0SidebarMenuItem><a t0SidebarMenuButton href="#">Reports</a></li>
                  <li t0SidebarMenuItem><a t0SidebarMenuButton href="#">Invoices</a></li>
                </ul>
              </div>
            </div>
            <button t0SidebarRail></button>
          </aside>
          <main t0SidebarInset>
            <header class="flex h-12 items-center gap-2 px-4">
              <button t0SidebarTrigger aria-label="Toggle the inset panel" variant="outline" size="icon"></button>
              <span class="text-sm">Inset, off the canvas, starts collapsed: {{ inset.state().state }}</span>
            </header>
          </main>
        </div>
      </div>

      <div class="h-64 overflow-hidden rounded-lg border">
        <div t0SidebarProvider class="h-full min-h-0">
          <aside t0Sidebar collapsible="none" aria-label="Fixed navigation" class="border-r">
            <div t0SidebarHeader><span class="px-2 text-sm font-medium">Never collapses</span></div>
            <div t0SidebarContent>
              <div t0SidebarGroup>
                <ul t0SidebarMenu>
                  <li t0SidebarMenuItem><a t0SidebarMenuButton href="#" isActive>Overview</a></li>
                  <li t0SidebarMenuItem><a t0SidebarMenuButton href="#">Members</a></li>
                </ul>
              </div>
            </div>
          </aside>
          <main t0SidebarInset><p class="p-4 text-sm">collapsible="none"</p></main>
        </div>
      </div>

      <div class="relative h-[36rem] overflow-hidden rounded-lg border [transform:translateZ(0)]">
        <div t0SidebarProvider class="h-full min-h-0">
          <aside t0Sidebar collapsible="icon" aria-label="Highlighted navigation" containerClass="h-full">
            <div t0SidebarContent>
              <div t0SidebarGroup>
                <div t0SidebarGroupLabel>Highlight on the active button</div>
                <ul t0SidebarMenu>
                  <li t0SidebarMenuHighlight></li>
                  @for (page of pages; track page) {
                    <li t0SidebarMenuItem>
                      <button t0SidebarMenuButton [isActive]="active() === page" (click)="active.set(page)">
                        <svg lucideFolder />
                        <span>{{ page }}</span>
                      </button>
                    </li>
                  }
                  <li t0SidebarMenuItem>
                    <button t0SidebarMenuButton size="lg" [isActive]="active() === 'Accounts'" (click)="active.set('Accounts')">
                      <svg lucideFolder />
                      <span>Accounts</span>
                    </button>
                  </li>
                </ul>
              </div>
              <div t0SidebarGroup>
                <div t0SidebarGroupLabel>Disabled</div>
                <ul t0SidebarMenu>
                  <li t0SidebarMenuHighlight></li>
                  <li t0SidebarMenuItem>
                    <button t0SidebarMenuButton isActive disabled><svg lucideFolder /><span>Locked</span></button>
                  </li>
                </ul>
              </div>
              <div t0SidebarGroup>
                <div t0SidebarGroupLabel>Highlight under the mouse and the focus</div>
                <ul t0SidebarMenu highlight="hover">
                  <li t0SidebarMenuHighlight></li>
                  <li t0SidebarMenuItem>
                    <div t0Collapsible defaultOpen>
                      <button t0CollapsibleTrigger data-sidebar="menu-button" data-size="default" [class]="menuButton()">
                        <svg lucideFolder />
                        <span>Guides</span>
                      </button>
                      <div t0CollapsiblePanel class="motion-collapse">
                        <ul t0SidebarMenuSub highlight="hover">
                          <li t0SidebarMenuHighlight></li>
                          @for (guide of guides; track guide) {
                            <li t0SidebarMenuSubItem>
                              <a t0SidebarMenuSubButton href="#"><span>{{ guide }}</span></a>
                            </li>
                          }
                        </ul>
                      </div>
                    </div>
                  </li>
                  <li t0SidebarMenuItem>
                    <a t0SidebarMenuButton href="#" isActive><svg lucideSettings /><span>Active and under the mouse</span></a>
                  </li>
                  <li t0SidebarMenuItem>
                    <a t0SidebarMenuButton href="#"><svg lucideInbox /><span>Changelog</span></a>
                  </li>
                </ul>
              </div>
            </div>
          </aside>
          <main t0SidebarInset>
            <header class="flex h-12 items-center gap-2 px-4">
              <button t0SidebarTrigger aria-label="Toggle the highlighted panel"></button>
            </header>
          </main>
        </div>
      </div>
    </div>
  `,
})
export class SidebarLab {
  protected readonly menuButton = sidebarMenuButtonVariants;
  protected readonly pages = ['Orders', 'Customers', 'Products'];
  protected readonly guides = ['Install', 'Deploy', 'Upgrade'];
  protected readonly active = signal('Orders');
}
