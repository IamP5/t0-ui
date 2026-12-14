import { Component } from '@angular/core';
import { Marquee, MarqueeContent, MarqueeToggle } from '@/components/ui/marquee/marquee';
import { LOGOS } from './logos';

// Under reduced motion the strip stands still and a person scrolls it, and the button is gone.
@Component({
  selector: 't0-logo-cloud-01',
  imports: [Marquee, MarqueeContent, MarqueeToggle],
  host: { class: 'block w-full px-6 py-12 md:py-16' },
  template: `
    <section aria-labelledby="logo-cloud-01-title" class="mx-auto flex w-full max-w-5xl flex-col gap-8">
      <h2 id="logo-cloud-01-title" class="text-center text-sm text-balance text-muted-foreground">Teams that answer their customers with Acme</h2>
      <div t0Marquee aria-labelledby="logo-cloud-01-title" gap="3rem" duration="40s">
        <ng-template t0MarqueeContent>
          @for (logo of logos; track logo.name) {
            <span class="flex items-center gap-2 text-lg font-semibold whitespace-nowrap text-muted-foreground">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" class="size-6 shrink-0"><path [attr.d]="logo.path" /></svg>
              {{ logo.name }}
            </span>
          }
        </ng-template>
        <button t0MarqueeToggle aria-label="Pause the logos"></button>
      </div>
    </section>
  `,
})
export class LogoCloud01 {
  protected readonly logos = LOGOS;
}
