import { Component } from '@angular/core';
import { Item, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item/item';
import { Marquee, MarqueeContent } from '@/components/ui/marquee/marquee';

@Component({
  selector: 'docs-marquee-vertical-demo',
  imports: [Item, ItemContent, ItemDescription, ItemTitle, Marquee, MarqueeContent],
  host: { class: 'block w-full max-w-xs' },
  template: `
    <div t0Marquee direction="up" gap="0.5rem" duration="20s" aria-label="Recent activity" class="h-72">
      <ng-template t0MarqueeContent>
        @for (event of events; track event.title) {
          <div t0Item variant="outline" size="sm">
            <div t0ItemContent>
              <div t0ItemTitle>{{ event.title }}</div>
              <p t0ItemDescription>{{ event.text }}</p>
            </div>
          </div>
        }
      </ng-template>
    </div>
  `,
})
export class MarqueeVerticalDemo {
  protected readonly events = [
    { title: 'Deploy finished', text: 'Build 482 is live in Frankfurt.' },
    { title: 'New member', text: 'Priya joined the design team.' },
    { title: 'Invoice paid', text: 'Invoice 1093 was paid in full.' },
    { title: 'Backup done', text: 'The nightly backup took 4 minutes.' },
    { title: 'Alert closed', text: 'Response times are back to normal.' },
  ];
}
