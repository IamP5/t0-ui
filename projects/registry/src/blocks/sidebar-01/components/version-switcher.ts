import { Component, input, linkedSignal } from '@angular/core';
import { LucideCheck, LucideChevronsUpDown, LucideGalleryVerticalEnd } from '@lucide/angular';
import {
  Menu,
  MenuContent,
  MenuHighlight,
  MenuItem,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import {
  SidebarMenu,
  SidebarMenuItem,
  sidebarMenuButtonVariants,
} from '@/components/ui/sidebar/sidebar';
import { PopupLazy } from '@/lib/popup';

// One element holds one ui-sdk part, so the menu button is the menu's trigger, with the look of a
// menu button.
@Component({
  selector: 't0-version-switcher',
  imports: [
    LucideCheck,
    LucideChevronsUpDown,
    LucideGalleryVerticalEnd,
    Menu,
    MenuContent,
    MenuHighlight,
    MenuItem,
    MenuTrigger,
    PopupLazy,
    SidebarMenu,
    SidebarMenuItem,
  ],
  host: { class: 'contents' },
  template: `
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
              <svg lucideGalleryVerticalEnd class="size-4" />
            </div>
            <div class="flex flex-col gap-0.5 leading-none">
              <span class="font-medium">Documentation</span>
              <span>v{{ selectedVersion() }}</span>
            </div>
            <svg lucideChevronsUpDown class="ml-auto" />
          </button>
          <div t0MenuContent align="start">
            <ng-container *t0PopupLazy>
              <span t0MenuHighlight></span>
              @for (version of versions(); track version) {
                <div t0MenuItem [value]="version" (select)="selectedVersion.set(version)">
                  v{{ version }}
                  @if (version === selectedVersion()) {
                    <svg lucideCheck class="ml-auto" />
                  }
                </div>
              }
            </ng-container>
          </div>
        </ng-container>
      </li>
    </ul>
  `,
})
export class VersionSwitcher {
  readonly versions = input.required<readonly string[]>();
  readonly defaultVersion = input.required<string>();

  protected readonly selectedVersion = linkedSignal(() => this.defaultVersion());
  protected readonly menuButton = sidebarMenuButtonVariants;
}
