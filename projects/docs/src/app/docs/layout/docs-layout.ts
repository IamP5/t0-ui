import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterOutlet } from '@angular/router';
import { Sidebar, SidebarContent, SidebarProvider } from '@/components/ui/sidebar/sidebar';
import type { DocSection } from '../content/types';
import { DocsSidebar } from './docs-sidebar';

// The frame of every /docs route: upstream's app/(app)/docs/layout.tsx. The route resolves `tree`,
// and this reads it from the route data, so it does not depend on the router binding inputs.
// Upstream shows demos in iframes; here they render inline, so `has-data-[variant=inset]:bg-transparent`
// replaces the provider's `has-data-[variant=inset]:bg-sidebar`, which a demo's inset sidebar would
// otherwise trigger on the whole page.
@Component({
  selector: 'docs-layout',
  imports: [DocsSidebar, RouterOutlet, Sidebar, SidebarContent, SidebarProvider],
  host: { class: 'contents' },
  template: `
    <div class="container-wrapper flex flex-1 flex-col px-2">
      <div
        t0SidebarProvider
        [style.--sidebar-width]="'calc(var(--spacing) * 72)'"
        class="min-h-min flex-1 items-start px-0 has-data-[variant=inset]:bg-transparent [--top-spacing:0] lg:grid lg:grid-cols-[var(--sidebar-width)_minmax(0,1fr)] lg:[--top-spacing:calc(var(--spacing)*4)] 3xl:fixed:container 3xl:fixed:px-3"
      >
        <nav
          t0Sidebar
          collapsible="none"
          aria-label="Docs"
          class="sticky top-[calc(var(--header-height)+0.6rem)] z-30 hidden h-[calc(100svh-10rem)] overflow-hidden overscroll-none bg-transparent [--sidebar-menu-width:--spacing(56)] lg:flex"
        >
          <div
            class="absolute top-12 right-2 bottom-0 hidden h-full w-px bg-[linear-gradient(to_bottom,transparent_0%,var(--border)_10%,var(--border)_90%,transparent_100%)] lg:flex"
          ></div>
          <div
            t0SidebarContent
            [docsSidebar]="tree()"
            class="w-(--sidebar-menu-width) scroll-fade scrollbar-none gap-2 overflow-x-hidden pl-2.5"
          ></div>
        </nav>
        <div class="h-full w-full"><router-outlet /></div>
      </div>
    </div>
  `,
})
export class DocsLayout {
  readonly #data = toSignal(inject(ActivatedRoute).data, { requireSync: true });
  protected readonly tree = computed(() => this.#data()['tree'] as readonly DocSection[]);
}
