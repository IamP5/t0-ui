import { Component, model } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';
import { docsTree } from '../../docs/generated';
import { siteConfig } from '../config';
import { mobileNavGroups } from './groups';
import { MobileNavLabel, TRIGGER_CLASS } from './trigger';

// Loads in its own chunk with the page tree. mobile-nav.ts draws the trigger until it does.
@Component({
  selector: 'site-mobile-nav-menu',
  imports: [MobileNavLabel, NgTemplateOutlet, Popover, PopoverContent, PopoverTrigger, PopupLazy, RouterLink],
  host: { class: 'contents' },
  template: `
    <ng-container t0Popover [(open)]="open">
      <button t0PopoverTrigger variant="ghost" [class]="trigger">
        <site-mobile-nav-label />
      </button>
      <div
        t0PopoverContent
        side="bottom"
        align="start"
        [alignOffset]="-16"
        [sideOffset]="14"
        [collisionPadding]="0"
        class="no-scrollbar block h-(--available-height) w-(--available-width) overflow-y-auto rounded-none border-none bg-background/90 p-0 shadow-none ring-0 backdrop-blur [--motion-duration:0s] [--motion-exit-duration:100ms] [--motion-slide-distance:0px]"
      >
        <ng-container *t0PopupLazy>
          <div class="flex flex-col gap-12 overflow-auto px-6 py-6">
            @for (group of [groups.menu, groups.sections]; track group.id) {
              <ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{ $implicit: group }" />
            }
            <div class="flex flex-col gap-8">
              @for (group of groups.tree; track group.id) {
                <ng-container [ngTemplateOutlet]="list" [ngTemplateOutletContext]="{ $implicit: group }" />
              }
            </div>
          </div>
        </ng-container>
      </div>
    </ng-container>

    <ng-template #list let-group>
      <div class="flex flex-col gap-4">
        <div class="text-sm font-medium text-muted-foreground">{{ group.title }}</div>
        <div class="flex flex-col gap-3">
          @for (link of group.links; track link.url) {
            <a [routerLink]="link.url" (click)="open.set(false)" class="flex items-center gap-2 text-2xl font-medium">
              {{ link.title }}
              @if (link.isNew) {
                <span class="flex size-2 rounded-full bg-blue-500" title="New"></span>
              }
            </a>
          }
        </div>
      </div>
    </ng-template>
  `,
})
export class MobileNavMenu {
  readonly open = model(false);

  protected readonly trigger = TRIGGER_CLASS;
  protected readonly groups = mobileNavGroups(docsTree, siteConfig.navItems);
}
