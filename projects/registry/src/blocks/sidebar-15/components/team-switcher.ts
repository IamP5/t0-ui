import { Component, input, linkedSignal } from '@angular/core';
import { LucideChevronDown, LucideDynamicIcon, type LucideIconInput, LucidePlus } from '@lucide/angular';
import {
  Menu,
  MenuContent,
  MenuGroupLabel,
  MenuHighlight,
  MenuItem,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { SidebarMenu, SidebarMenuItem, sidebarMenuButtonVariants } from '@/components/ui/sidebar/sidebar';
import { PopupLazy } from '@/lib/popup';

export interface Team {
  name: string;
  logo: LucideIconInput;
  plan: string;
}

@Component({
  selector: 't0-team-switcher',
  imports: [
    LucideChevronDown,
    LucideDynamicIcon,
    LucidePlus,
    Menu,
    MenuContent,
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
    @if (activeTeam(); as active) {
      <ul t0SidebarMenu>
        <li t0SidebarMenuItem>
          <ng-container t0Menu presentation="auto">
            <button t0MenuTrigger data-sidebar="menu-button" data-size="default" [class]="trigger">
              <div
                class="flex aspect-square size-5 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground"
              >
                <svg [lucideIcon]="active.logo" class="size-3" />
              </div>
              <span class="truncate font-medium">{{ active.name }}</span>
              <svg lucideChevronDown class="opacity-50" />
            </button>
            <div t0MenuContent class="w-64 rounded-lg" align="start" side="bottom" [sideOffset]="4">
              <ng-container *t0PopupLazy>
                <span t0MenuHighlight></span>
                <div t0MenuGroupLabel class="text-xs text-muted-foreground">Teams</div>
                @for (team of teams(); track team.name; let index = $index) {
                  <div
                    t0MenuItem
                    [value]="team.name"
                    [shortcut]="'mod+' + (index + 1)"
                    class="gap-2 p-2"
                    (select)="activeTeam.set(team)"
                  >
                    <div class="flex size-6 items-center justify-center rounded-xs border">
                      <svg [lucideIcon]="team.logo" class="size-4 shrink-0" />
                    </div>
                    {{ team.name }}
                    <span t0MenuShortcut></span>
                  </div>
                }
                <div t0MenuSeparator></div>
                <div t0MenuItem value="add-team" class="gap-2 p-2">
                  <div class="flex size-6 items-center justify-center rounded-md border bg-background">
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
  readonly teams = input.required<Team[]>();

  protected readonly activeTeam = linkedSignal<Team | undefined>(() => this.teams()[0]);
  protected readonly trigger = [sidebarMenuButtonVariants(), 'w-fit px-1.5'];
}
