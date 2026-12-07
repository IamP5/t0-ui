import { DOCUMENT } from '@angular/common';
import { Component, afterRenderEffect, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@/components/ui/button/button';
import { cn } from '@/lib/utils';
import type { DocHeading } from '../content/types';

// Upstream's DocsTableOfContents, list variant. It lists the headings down to depth 4, as upstream styles them.
@Component({
  selector: 'nav[docsToc]',
  imports: [Button, RouterLink],
  host: { 'aria-label': 'On This Page', class: 'flex flex-col gap-2 p-4 pt-0 text-sm' },
  template: `
    <p class="h-6 bg-background text-xs font-medium text-muted-foreground">On This Page</p>
    @for (item of items(); track item.id) {
      <a
        t0Button
        variant="link"
        [routerLink]="[]"
        [fragment]="item.id"
        [attr.aria-label]="'Jump to the heading ' + item.text"
        [attr.data-active]="active() === item.id"
        [attr.data-depth]="item.depth"
        [class]="link"
        >{{ item.text }}</a
      >
    }
  `,
})
export class DocsToc {
  readonly headings = input.required<readonly DocHeading[]>({ alias: 'docsToc' });

  protected readonly items = computed(() => this.headings().filter((heading) => heading.depth <= 4));
  protected readonly active = signal<string | null>(null);
  // Upstream's links are plain anchors. The first line undoes the button box so the registry part reads as text.
  protected readonly link = cn(
    'h-auto justify-start rounded-none border-0 p-0 text-left font-normal whitespace-normal select-auto hover:no-underline',
    'text-[0.8rem] text-muted-foreground no-underline transition-colors hover:text-foreground data-[active=true]:font-medium data-[active=true]:text-foreground data-[depth=3]:pl-4 data-[depth=4]:pl-6',
  );

  constructor() {
    const document = inject(DOCUMENT);
    // The headings are in the page body, which renders in the same pass as this list.
    afterRenderEffect((onCleanup) => {
      const items = this.items();
      this.active.set(null);
      if (typeof IntersectionObserver === 'undefined') return;
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) if (entry.isIntersecting) this.active.set(entry.target.id);
        },
        { rootMargin: '0% 0% -80% 0%' },
      );
      for (const { id } of items) {
        const heading = document.getElementById(id);
        if (heading) observer.observe(heading);
      }
      onCleanup(() => observer.disconnect());
    });
  }
}
