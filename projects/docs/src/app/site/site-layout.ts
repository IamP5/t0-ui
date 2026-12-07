import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MotionSettings } from '../shell/motion-settings';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

@Component({
  selector: 'site-layout',
  imports: [RouterOutlet, SiteFooter, SiteHeader],
  host: { class: 'contents' },
  template: `
    <div
      data-slot="layout"
      class="group/layout relative z-10 flex min-h-svh flex-col bg-background has-data-[slot=designer]:h-svh has-data-[slot=designer]:overflow-hidden"
      [attr.data-motion]="motion.state().reduced ? 'reduced' : null"
    >
      <header siteHeader></header>
      <main class="flex min-h-0 flex-1 flex-col">
        <router-outlet />
      </main>
      <footer siteFooter></footer>
    </div>
  `,
})
export class SiteLayout {
  protected readonly motion = inject(MotionSettings);
}
