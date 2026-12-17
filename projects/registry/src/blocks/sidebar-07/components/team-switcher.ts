import { Component, inject, input, linkedSignal } from '@angular/core';
import {
  LucideChevronsUpDown,
  LucideDynamicIcon,
  type LucideIconInput,
  LucidePlus,
} from '@lucide/angular';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuHighlight,
  MenuItem,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarProvider,
  sidebarMenuButtonVariants,
} from '@/components/ui/sidebar/sidebar';
import { PopupLazy } from '@/lib/popup';

export interface Team {
  readonly name: string;
  readonly logo: LucideIconInput;
  readonly plan: string;
}

// One element holds one ui-sdk part, so the menu button is the menu's trigger, with the look of a
// menu button. The menu item's shortcut draws the ⌘1 to ⌘3 that shadcn writes by hand.
@Component({
  selector: 't0-team-switcher',
  imports: [
    LucideChevronsUpDown,
    LucideDynamicIcon,
    LucidePlus,
    Menu,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuHighlight,
    MenuItem,
    MenuSeparator,
    MenuShortcut,
    MenuTrigger,
    PopupLazy,
    SidebarMenu,
    SidebarMenuItem,
  ],
  host: { class: 'contents' },
  template: `
    @if (activeTeam(); as team) {
      <ul t0SidebarMenu>
        <li t0SidebarMenuItem>
          <ng-container t0Menu presentation="auto">
            <button
              t0MenuTrigger
              data-sidebar="menu-button"
              data-size="lg"
              [class]="[
                menuButton({ size: 'lg' }),
                'data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground',
              ]"
            >
              <div
                class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
              >
                <svg [lucideIcon]="team.logo" class="size-4" />
              </div>
              <div class="grid flex-1 text-left text-sm leading-tight">
                <span class="truncate font-medium">{{ team.name }}</span>
                <span class="truncate text-xs">{{ team.plan }}</span>
              </div>
              <svg lucideChevronsUpDown class="ml-auto" />
            </button>
            <div
              t0MenuContent
              class="min-w-56 rounded-lg"
              align="start"
              [side]="sidebar.state().isMobile ? 'bottom' : 'right'"
              [sideOffset]="4"
            >
              <ng-container *t0PopupLazy>
                <span t0MenuHighlight></span>
                <div t0MenuGroup>
                  <div t0MenuGroupLabel class="text-xs text-muted-foreground">Teams</div>
                  @for (each of teams(); track each.name; let index = $index) {
                    <div
                      t0MenuItem
                      [value]="each.name"
                      [shortcut]="'mod+' + (index + 1)"
                      class="gap-2 p-2"
                      (select)="activeTeam.set(each)"
                    >
                      <div class="flex size-6 items-center justify-center rounded-md border">
                        <svg [lucideIcon]="each.logo" class="size-3.5 shrink-0" />
                      </div>
                      {{ each.name }}
                      <span t0MenuShortcut></span>
                    </div>
                  }
                </div>
                <div t0MenuSeparator></div>
                <div t0MenuItem value="add-team" class="gap-2 p-2">
                  <div
                    class="flex size-6 items-center justify-center rounded-md border bg-transparent"
                  >
                    <svg lucidePlus class="size-4" />
                  </div>
                  <div class="font-medium text-muted-foreground">Add team</div>
                </div>
              </ng-container>
            </div>
          </ng-container>
        </li>
      </ul>
    }
  `,
})
export class TeamSwitcher {
  readonly teams = input.required<readonly Team[]>();

  protected readonly activeTeam = linkedSignal<Team | undefined>(() => this.teams()[0]);
  protected readonly sidebar = inject(SidebarProvider);
  protected readonly menuButton = sidebarMenuButtonVariants;
}
