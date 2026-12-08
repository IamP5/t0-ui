import { Component, DestroyRef, ElementRef, afterRenderEffect, computed, inject, input, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar/sidebar';
import type { DocSection } from '../content/types';
import { isActiveItem, sidebarGroups } from './sidebar-nav';
import { readScrollState, restoreSidebarScroll, saveScrollState } from './sidebar-scroll';

const pathOf = (url: string) => url.split(/[?#]/)[0];

// Goes on the `t0SidebarContent` element, which is the scroller.
@Component({
  selector: '[docsSidebar]',
  imports: [RouterLink, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem],
  host: { 'data-docs-sidebar-content': '' },
  template: `
    @for (group of groups(); track group.id) {
      <div t0SidebarGroup [class]="$first ? 'pt-12' : ''">
        <div t0SidebarGroupLabel class="font-medium text-muted-foreground">{{ group.title }}</div>
        <div t0SidebarGroupContent>
          <ul t0SidebarMenu [class]="$first ? 'gap-1' : 'gap-0.5'">
            @for (item of group.items; track item.url) {
              <li t0SidebarMenuItem>
                <a
                  t0SidebarMenuButton
                  [routerLink]="item.url"
                  [isActive]="item.active"
                  [attr.aria-current]="item.active ? 'page' : null"
                  [attr.aria-label]="item.label"
                  class="relative h-[30px] w-fit overflow-visible border border-transparent text-[0.8rem] font-medium after:absolute after:inset-x-0 after:-inset-y-1 after:z-0 after:rounded-md data-active:border-accent data-active:bg-accent 3xl:fixed:w-full 3xl:fixed:max-w-48"
                >
                  <span class="absolute inset-0 flex w-(--sidebar-menu-width) bg-transparent"></span>
                  {{ item.title }}
                  @if (item.isNew) {
                    <span class="flex size-2 rounded-full bg-blue-500" title="New"></span>
                  }
                </a>
              </li>
            }
          </ul>
        </div>
      </div>
    }
  `,
})
export class DocsSidebar {
  readonly tree = input.required<readonly DocSection[]>({ alias: 'docsSidebar' });

  readonly #router = inject(Router);
  readonly #scroller = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #path = toSignal(
    this.#router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => pathOf(this.#router.url)),
    ),
    { initialValue: pathOf(this.#router.url) },
  );

  protected readonly groups = computed(() => {
    const path = this.#path();
    return sidebarGroups(this.tree()).map((group) => ({
      ...group,
      items: group.items.map((item) => ({ ...item, active: isActiveItem(item, path) })),
    }));
  });

  constructor() {
    const save = () => saveScrollState(sessionStorage, { pathname: untracked(this.#path), scrollTop: this.#scroller.scrollTop });
    this.#scroller.addEventListener('scroll', save, { passive: true });
    inject(DestroyRef).onDestroy(() => this.#scroller.removeEventListener('scroll', save));
    afterRenderEffect(() => {
      const path = this.#path();
      this.groups();
      restoreSidebarScroll(this.#scroller, path, readScrollState(sessionStorage));
      save();
    });
  }
}
