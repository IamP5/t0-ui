import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Marquee, MarqueeContent } from '@/components/ui/marquee/marquee';

@Component({
  selector: 'docs-marquee-links-demo',
  imports: [Button, Marquee, MarqueeContent],
  host: { class: 'block w-full' },
  template: `
    <div t0Marquee aria-label="Topics" gap="0.5rem">
      <ng-template t0MarqueeContent>
        @for (topic of topics; track topic) {
          <a t0Button variant="outline" size="sm" href="#">{{ topic }}</a>
        }
      </ng-template>
    </div>
  `,
})
export class MarqueeLinksDemo {
  protected readonly topics = ['Accessibility', 'Forms', 'Layout', 'Motion', 'Navigation', 'Overlays', 'Testing', 'Theming', 'Typography'];
}
