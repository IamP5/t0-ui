import { Component } from '@angular/core';
import { SiteHeader } from './components/site-header';

@Component({
  selector: 't0-header-01',
  imports: [SiteHeader],
  // The page has the height of the header, so what sticks or is linked to below it can leave room for it.
  host: { class: 'flex min-h-svh w-full flex-col [--header-height:--spacing(16)]' },
  template: `
    <t0-site-header class="sticky top-0 z-40" />
    <main class="flex-1 p-6">
      <div class="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div class="aspect-video rounded-xl bg-muted/50"></div>
        <div class="grid auto-rows-min gap-6 md:grid-cols-3">
          <div class="aspect-video rounded-xl bg-muted/50"></div>
          <div class="aspect-video rounded-xl bg-muted/50"></div>
          <div class="aspect-video rounded-xl bg-muted/50"></div>
        </div>
      </div>
    </main>
  `,
})
export class Header01 {}
