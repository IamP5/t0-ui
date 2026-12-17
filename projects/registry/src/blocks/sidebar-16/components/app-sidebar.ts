import { Component, inject } from '@angular/core';
import {
  LucideBookOpen,
  LucideBot,
  LucideChartPie,
  LucideChevronRight,
  LucideCommand,
  LucideDynamicIcon,
  LucideEllipsis,
  LucideFolder,
  LucideFrame,
  LucideLifeBuoy,
  LucideMap,
  LucideSend,
  LucideSettings2,
  LucideShare,
  LucideSquareTerminal,
  LucideTrash2,
} from '@lucide/angular';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import {
  Menu,
  MenuContent,
  MenuHighlight,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  sidebarMenuActionClasses,
  sidebarMenuActionHoverClasses,
} from '@/components/ui/sidebar/sidebar';
import { PopupLazy } from '@/lib/popup';
import { NavUser } from './nav-user';

// This is sample data. `label` names a link whose title another control of the page also has.
const data = {
  user: {
    name: 'shadcn',
    email: 'm@example.com',
    avatar: 'https://github.com/shadcn.png',
  },
  navMain: [
    {
      title: 'Playground',
      url: '#',
      icon: LucideSquareTerminal,
      isActive: true,
      items: [
        { title: 'History', url: '#' },
        { title: 'Starred', url: '#' },
        { title: 'Settings', url: '#', label: 'Playground settings' },
      ],
    },
    {
      title: 'Models',
      url: '#',
      icon: LucideBot,
      items: [
        { title: 'Genesis', url: '#' },
        { title: 'Explorer', url: '#' },
        { title: 'Quantum', url: '#' },
      ],
    },
    {
      title: 'Documentation',
      url: '#',
      icon: LucideBookOpen,
      items: [
        { title: 'Introduction', url: '#' },
        { title: 'Get Started', url: '#' },
        { title: 'Tutorials', url: '#' },
        { title: 'Changelog', url: '#' },
      ],
    },
    {
      title: 'Settings',
      url: '#',
      icon: LucideSettings2,
      items: [
        { title: 'General', url: '#' },
        { title: 'Team', url: '#' },
        { title: 'Billing', url: '#' },
        { title: 'Limits', url: '#' },
      ],
    },
  ] as {
    title: string;
    url: string;
    icon: typeof LucideBot;
    isActive?: boolean;
    items: { title: string; url: string; label?: string }[];
  }[],
  navSecondary: [
    { title: 'Support', url: '#', icon: LucideLifeBuoy },
    { title: 'Feedback', url: '#', icon: LucideSend },
  ],
  projects: [
    { name: 'Design Engineering', url: '#', icon: LucideFrame },
    { name: 'Sales & Marketing', url: '#', icon: LucideChartPie },
    { name: 'Travel', url: '#', icon: LucideMap },
  ],
};

// shadcn's NavMain, NavProjects and NavSecondary are the three groups of the content, written
// inline. Each toggle and each "More" action is named after its row, so an agent can tell them apart.
@Component({
  selector: 't0-app-sidebar',
  imports: [
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideChevronRight,
    LucideCommand,
    LucideDynamicIcon,
    LucideEllipsis,
    LucideFolder,
    LucideShare,
    LucideTrash2,
    Menu,
    MenuContent,
    MenuHighlight,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    NavUser,
    PopupLazy,
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
  ],
  host: { class: 'contents' },
  template: `
    <aside
      t0Sidebar
      containerClass="top-(--header-height) h-[calc(100svh-var(--header-height))]!"
      aria-label="Main navigation"
    >
      <div t0SidebarHeader>
        <ul t0SidebarMenu>
          <li t0SidebarMenuItem>
            <a t0SidebarMenuButton size="lg" href="#">
              <div
                class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
              >
                <svg lucideCommand class="size-4" />
              </div>
              <div class="grid flex-1 text-left text-sm leading-tight">
                <span class="truncate font-medium">Acme Inc</span>
                <span class="truncate text-xs">Enterprise</span>
              </div>
            </a>
          </li>
        </ul>
      </div>
      <div t0SidebarContent>
        <div t0SidebarGroup>
          <div t0SidebarGroupLabel>Platform</div>
          <ul t0SidebarMenu>
            @for (item of data.navMain; track item.title) {
              <li t0SidebarMenuItem t0Collapsible [defaultOpen]="item.isActive ?? false">
                <a t0SidebarMenuButton [href]="item.url">
                  <svg [lucideIcon]="item.icon" />
                  <span>{{ item.title }}</span>
                </a>
                @if (item.items.length) {
                  <button
                    t0CollapsibleTrigger
                    data-sidebar="menu-action"
                    [class]="toggle"
                    [attr.aria-label]="'Toggle ' + item.title"
                  >
                    <svg lucideChevronRight />
                    <span class="sr-only">Toggle</span>
                  </button>
                  <div t0CollapsiblePanel>
                    <ul t0SidebarMenuSub>
                      @for (sub of item.items; track sub.title) {
                        <li t0SidebarMenuSubItem>
                          <a t0SidebarMenuSubButton [href]="sub.url" [attr.aria-label]="sub.label ?? null">
                            <span>{{ sub.title }}</span>
                          </a>
                        </li>
                      }
                    </ul>
                  </div>
                }
              </li>
            }
          </ul>
        </div>
        <div t0SidebarGroup class="group-data-[collapsible=icon]:hidden">
          <div t0SidebarGroupLabel>Projects</div>
          <ul t0SidebarMenu>
            @for (item of data.projects; track item.name) {
              <li t0SidebarMenuItem>
                <a t0SidebarMenuButton [href]="item.url">
                  <svg [lucideIcon]="item.icon" />
                  <span>{{ item.name }}</span>
                </a>
                <ng-container t0Menu presentation="auto">
                  <button
                    t0MenuTrigger
                    data-sidebar="menu-action"
                    [class]="action"
                    [attr.aria-label]="'More: ' + item.name"
                  >
                    <svg lucideEllipsis />
                    <span class="sr-only">More</span>
                  </button>
                  <div
                    t0MenuContent
                    class="w-48"
                    [side]="sidebar.state().isMobile ? 'bottom' : 'right'"
                    [align]="sidebar.state().isMobile ? 'end' : 'start'"
                  >
                    <ng-container *t0PopupLazy>
                      <span t0MenuHighlight></span>
                      <div t0MenuItem value="view">
                        <svg lucideFolder class="text-muted-foreground" />
                        <span>View Project</span>
                      </div>
                      <div t0MenuItem value="share">
                        <svg lucideShare class="text-muted-foreground" />
                        <span>Share Project</span>
                      </div>
                      <div t0MenuSeparator></div>
                      <div t0MenuItem value="delete">
                        <svg lucideTrash2 class="text-muted-foreground" />
                        <span>Delete Project</span>
                      </div>
                    </ng-container>
                  </div>
                </ng-container>
              </li>
            }
            <li t0SidebarMenuItem>
              <button t0SidebarMenuButton>
                <svg lucideEllipsis />
                <span>More</span>
              </button>
            </li>
          </ul>
        </div>
        <div t0SidebarGroup class="mt-auto">
          <div t0SidebarGroupContent>
            <ul t0SidebarMenu>
              @for (item of data.navSecondary; track item.title) {
                <li t0SidebarMenuItem>
                  <a t0SidebarMenuButton size="sm" [href]="item.url">
                    <svg [lucideIcon]="item.icon" />
                    <span>{{ item.title }}</span>
                  </a>
                </li>
              }
            </ul>
          </div>
        </div>
      </div>
      <div t0SidebarFooter>
        <t0-nav-user [user]="data.user" />
      </div>
    </aside>
  `,
})
export class AppSidebar {
  protected readonly data = data;
  protected readonly sidebar = inject(SidebarProvider);
  protected readonly toggle = [sidebarMenuActionClasses, 'data-open:rotate-90'];
  protected readonly action = [sidebarMenuActionClasses, sidebarMenuActionHoverClasses];
}
