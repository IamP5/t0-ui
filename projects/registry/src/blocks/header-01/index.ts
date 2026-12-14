import { Component } from '@angular/core';
import { SiteHeader } from './components/site-header';

@Component({
  selector: 't0-header-01',
  imports: [SiteHeader],
  host: { class: 'flex min-h-svh w-full flex-col' },
  template: `
    <t0-site-header class="sticky top-0 z-40" />
    <main class="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-6">
      <div class="aspect-video rounded-xl bg-muted/50"></div>
      <div class="grid auto-rows-min gap-6 md:grid-cols-3">
        <div class="aspect-video rounded-xl bg-muted/50"></div>
        <div class="aspect-video rounded-xl bg-muted/50"></div>
        <div class="aspect-video rounded-xl bg-muted/50"></div>
      </div>
    </main>
  `,
})
export class Header01 {}
