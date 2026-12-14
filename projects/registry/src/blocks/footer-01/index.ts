import { Component } from '@angular/core';
import { SiteFooter } from './components/site-footer';

@Component({
  selector: 't0-footer-01',
  imports: [SiteFooter],
  host: { class: 'flex min-h-svh w-full flex-col' },
  template: `
    <main class="flex min-h-40 flex-1 p-6">
      <div class="flex-1 rounded-xl bg-muted/50"></div>
    </main>
    <t0-site-footer />
  `,
})
export class Footer01 {}
