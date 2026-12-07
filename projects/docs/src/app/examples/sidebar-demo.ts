import { Component, signal } from '@angular/core';
import {
  LucideAudioWaveform,
  LucideBadgeCheck,
  LucideBell,
  LucideBookOpen,
  LucideBot,
  LucideChartPie,
  LucideChevronRight,
  LucideChevronsUpDown,
  LucideCommand,
  LucideCreditCard,
  LucideDynamicIcon,
  LucideEllipsis,
  LucideFolder,
  LucideForward,
  LucideFrame,
  LucideGalleryVerticalEnd,
  LucideLogOut,
  LucideMap,
  LucidePlus,
  LucideSettings2,
  LucideSparkles,
  LucideSquareTerminal,
  LucideTrash,
} from '@lucide/angular';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  sidebarMenuActionClasses,
  sidebarMenuActionHoverClasses,
  sidebarMenuButtonVariants,
} from '@/components/ui/sidebar/sidebar';
import { PopupLazy } from '@/lib/popup';

const teams = [
  { name: 'Acme Inc', logo: LucideGalleryVerticalEnd, plan: 'Enterprise' },
  { name: 'Acme Corp.', logo: LucideAudioWaveform, plan: 'Startup' },
  { name: 'Evil Corp.', logo: LucideCommand, plan: 'Free' },
];

// shadcn's first group has a "Settings" item under Playground and a "Settings" group. Two controls
// with one name are one too many for an agent, so the item is "Presets" here. shadcn also gives each
// of these buttons a tooltip. A tooltip and a collapsible on one button are two components with one
// name, so the tooltip is in the lab, on a plain menu button.
const navMain = [
  { title: 'Playground', icon: LucideSquareTerminal, isActive: true, items: ['History', 'Starred', 'Presets'] },
  { title: 'Models', icon: LucideBot, isActive: false, items: ['Genesis', 'Explorer', 'Quantum'] },
  {
    title: 'Documentation',
    icon: LucideBookOpen,
    isActive: false,
    items: ['Introduction', 'Get Started', 'Tutorials', 'Changelog'],
  },
  { title: 'Settings', icon: LucideSettings2, isActive: false, items: ['General', 'Team', 'Billing', 'Limits'] },
];

// `options` names the action of each row. shadcn names all three "More".
const projects = [
  { name: 'Design Engineering', icon: LucideFrame, options: 'Design options' },
  { name: 'Sales & Marketing', icon: LucideChartPie, options: 'Sales options' },
  { name: 'Travel', icon: LucideMap, options: 'Travel options' },
];

@Component({
  selector: 'docs-sidebar-demo',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarImage,
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideBadgeCheck,
    LucideBell,
    LucideChevronRight,
    LucideChevronsUpDown,
    LucideCreditCard,
    LucideDynamicIcon,
    LucideEllipsis,
    LucideFolder,
    LucideForward,
    LucideLogOut,
    LucidePlus,
    LucideSparkles,
    LucideTrash,
    Menu,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuItem,
    MenuSeparator,
    MenuShortcut,
    MenuTrigger,
    PopupLazy,
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarProvider,
    SidebarRail,
    SidebarTrigger,
  ],
  template: `
    <!-- The transform makes this box the frame of the fixed sidebar, so it stays inside the page. -->
    <div class="relative h-[40rem] w-full overflow-hidden rounded-lg border [transform:translateZ(0)]">
      <div t0SidebarProvider #app="t0SidebarProvider" class="h-full min-h-0">
        <aside t0Sidebar collapsible="icon" aria-label="Main navigation" containerClass="h-full">
          <div t0SidebarHeader>
            <ul t0SidebarMenu>
              <li t0SidebarMenuItem>
                <ng-container t0Menu>
                  <button t0MenuTrigger data-sidebar="menu-button" data-size="lg" [class]="menuButton({ size: 'lg' })">
                    <div
                      class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
                    >
                      <svg [lucideIcon]="activeTeam().logo" class="size-4" />
                    </div>
                    <div class="grid flex-1 text-left text-sm leading-tight">
                      <span class="truncate font-medium">{{ activeTeam().name }}</span>
                      <span class="truncate text-xs">{{ activeTeam().plan }}</span>
                    </div>
                    <svg lucideChevronsUpDown class="ml-auto" />
                  </button>
                  <div
                    t0MenuContent
                    class="min-w-56 rounded-lg"
                    align="start"
                    [side]="app.state().isMobile ? 'bottom' : 'right'"
                    [sideOffset]="4"
                  >
                    <ng-container *t0PopupLazy>
                      <div t0MenuGroup>
                        <div t0MenuGroupLabel class="text-xs text-muted-foreground">Teams</div>
                        @for (team of teams; track team.name; let index = $index) {
                          <div
                            t0MenuItem
                            [value]="team.name"
                            [shortcut]="'mod+' + (index + 1)"
                            class="gap-2 p-2"
                            (click)="activeTeam.set(team)"
                          >
                            <div class="flex size-6 items-center justify-center rounded-md border">
                              <svg [lucideIcon]="team.logo" class="size-3.5 shrink-0" />
                            </div>
                            {{ team.name }}
                            <span t0MenuShortcut></span>
                          </div>
                        }
                      </div>
                      <div t0MenuSeparator></div>
                      <div t0MenuGroup>
                        <div t0MenuItem value="add-team" class="gap-2 p-2">
                          <div class="flex size-6 items-center justify-center rounded-md border bg-transparent">
                            <svg lucidePlus class="size-4" />
                          </div>
                          <div class="font-medium text-muted-foreground">Add team</div>
                        </div>
                      </div>
                    </ng-container>
                  </div>
                </ng-container>
              </li>
            </ul>
          </div>
          <div t0SidebarContent>
            <div t0SidebarGroup>
              <div t0SidebarGroupLabel>Platform</div>
              <ul t0SidebarMenu>
                @for (item of navMain; track item.title) {
                  <li t0SidebarMenuItem>
                    <div t0Collapsible [defaultOpen]="item.isActive" class="group/collapsible">
                      <button t0CollapsibleTrigger data-sidebar="menu-button" data-size="default" [class]="menuButton()">
                        <svg [lucideIcon]="item.icon" />
                        <span>{{ item.title }}</span>
                        <svg
                          lucideChevronRight
                          class="ml-auto transition-transform duration-motion-moderate group-data-open/collapsible:rotate-90"
                        />
                      </button>
                      <div t0CollapsiblePanel>
                        <ul t0SidebarMenuSub>
                          @for (title of item.items; track title) {
                            <li t0SidebarMenuSubItem>
                              <a t0SidebarMenuSubButton href="#"><span>{{ title }}</span></a>
                            </li>
                          }
                        </ul>
                      </div>
                    </div>
                  </li>
                }
              </ul>
            </div>
            <div t0SidebarGroup class="group-data-[collapsible=icon]:hidden">
              <div t0SidebarGroupLabel>Projects</div>
              <ul t0SidebarMenu>
                @for (project of projects; track project.name) {
                  <li t0SidebarMenuItem>
                    <a t0SidebarMenuButton href="#">
                      <svg [lucideIcon]="project.icon" />
                      <span>{{ project.name }}</span>
                    </a>
                    <ng-container t0Menu>
                      <button t0MenuTrigger data-sidebar="menu-action" [class]="menuAction">
                        <svg lucideEllipsis />
                        <span class="sr-only">{{ project.options }}</span>
                      </button>
                      <div
                        t0MenuContent
                        class="w-48 rounded-lg"
                        [side]="app.state().isMobile ? 'bottom' : 'right'"
                        [align]="app.state().isMobile ? 'end' : 'start'"
                      >
                        <ng-container *t0PopupLazy>
                          <div t0MenuItem value="view">
                            <svg lucideFolder class="text-muted-foreground" />
                            <span>View Project</span>
                          </div>
                          <div t0MenuItem value="share">
                            <svg lucideForward class="text-muted-foreground" />
                            <span>Share Project</span>
                          </div>
                          <div t0MenuSeparator></div>
                          <div t0MenuItem value="delete">
                            <svg lucideTrash class="text-muted-foreground" />
                            <span>Delete Project</span>
                          </div>
                        </ng-container>
                      </div>
                    </ng-container>
                  </li>
                }
                <li t0SidebarMenuItem>
                  <button t0SidebarMenuButton class="text-sidebar-foreground/70">
                    <svg lucideEllipsis class="text-sidebar-foreground/70" />
                    <span>More</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
          <div t0SidebarFooter>
            <ul t0SidebarMenu>
              <li t0SidebarMenuItem>
                <ng-container t0Menu>
                  <button t0MenuTrigger data-sidebar="menu-button" data-size="lg" [class]="menuButton({ size: 'lg' })">
                    <span t0Avatar class="h-8 w-8 rounded-lg">
                      <img t0AvatarImage src="https://github.com/shadcn.png" alt="shadcn" />
                      <span t0AvatarFallback class="rounded-lg">CN</span>
                    </span>
                    <div class="grid flex-1 text-left text-sm leading-tight">
                      <span class="truncate font-medium">shadcn</span>
                      <span class="truncate text-xs">m&#64;example.com</span>
                    </div>
                    <svg lucideChevronsUpDown class="ml-auto size-4" />
                  </button>
                  <div
                    t0MenuContent
                    class="min-w-56 rounded-lg"
                    align="end"
                    [side]="app.state().isMobile ? 'bottom' : 'right'"
                    [sideOffset]="4"
                  >
                    <ng-container *t0PopupLazy>
                      <div t0MenuGroup>
                        <div t0MenuGroupLabel class="p-0 font-normal">
                          <div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                            <span t0Avatar class="h-8 w-8 rounded-lg">
                              <img t0AvatarImage src="https://github.com/shadcn.png" alt="shadcn" />
                              <span t0AvatarFallback class="rounded-lg">CN</span>
                            </span>
                            <div class="grid flex-1 text-left text-sm leading-tight">
                              <span class="truncate font-medium">shadcn</span>
                              <span class="truncate text-xs">m&#64;example.com</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div t0MenuSeparator></div>
                      <div t0MenuGroup>
                        <div t0MenuItem value="upgrade"><svg lucideSparkles /> Upgrade to Pro</div>
                      </div>
                      <div t0MenuSeparator></div>
                      <div t0MenuGroup>
                        <div t0MenuItem value="account"><svg lucideBadgeCheck /> Account</div>
                        <div t0MenuItem value="billing"><svg lucideCreditCard /> Billing</div>
                        <div t0MenuItem value="notifications"><svg lucideBell /> Notifications</div>
                      </div>
                      <div t0MenuSeparator></div>
                      <div t0MenuGroup>
                        <div t0MenuItem value="log-out"><svg lucideLogOut /> Log out</div>
                      </div>
                    </ng-container>
                  </div>
                </ng-container>
              </li>
            </ul>
          </div>
          <button t0SidebarRail></button>
        </aside>
        <main t0SidebarInset>
          <header
            class="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-motion-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12"
          >
            <div class="flex items-center gap-2 px-4">
              <button t0SidebarTrigger class="-ml-1"></button>
            </div>
          </header>
        </main>
      </div>
    </div>
  `,
})
export class SidebarDemo {
  protected readonly teams = teams;
  protected readonly navMain = navMain;
  protected readonly projects = projects;
  protected readonly menuButton = sidebarMenuButtonVariants;
  protected readonly menuAction = [sidebarMenuActionClasses, sidebarMenuActionHoverClasses];
  protected readonly activeTeam = signal(teams[0]!);
}
