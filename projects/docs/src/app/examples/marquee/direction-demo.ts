import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import { Marquee, MarqueeContent, MarqueeToggle } from '@/components/ui/marquee/marquee';

@Component({
  selector: 'docs-marquee-direction-demo',
  imports: [Badge, Marquee, MarqueeContent, MarqueeToggle],
  host: { class: 'flex w-full flex-col gap-4' },
  template: `
    <div t0Marquee aria-label="Languages" gap="0.5rem">
      <ng-template t0MarqueeContent>
        @for (name of languages; track name) {
          <span t0Badge variant="secondary">{{ name }}</span>
        }
      </ng-template>
      <button t0MarqueeToggle aria-label="Pause the first row"></button>
    </div>
    <div t0Marquee aria-label="Tools" direction="end" gap="0.5rem">
      <ng-template t0MarqueeContent>
        @for (name of tools; track name) {
          <span t0Badge variant="outline">{{ name }}</span>
        }
      </ng-template>
      <button t0MarqueeToggle aria-label="Pause the second row"></button>
    </div>
  `,
})
export class MarqueeDirectionDemo {
  protected readonly languages = ['TypeScript', 'Python', 'Rust', 'Go', 'Swift', 'Kotlin', 'Ruby', 'Elixir'];
  protected readonly tools = ['Angular', 'Tailwind CSS', 'Vitest', 'Playwright', 'Postgres', 'Redis', 'Docker', 'Terraform'];
}
