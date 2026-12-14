import { Component } from '@angular/core';
import { LucideMail, LucideMessageCircle, LucidePhone } from '@lucide/angular';
import { Badge } from '@/components/ui/badge/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item/item';
import { InView, Stagger, StaggerItem } from '@/lib/in-view';

// A picture of the product, drawn with components so it follows the theme. It has no controls, and a
// screen reader reads its `aria-label` in place of the rows. Put a screenshot of your product here.
// A row that is on the screen at load is drawn at once, and one below the screen enters on scroll.
@Component({
  selector: 't0-inbox-preview',
  imports: [
    Badge,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    InView,
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemMedia,
    ItemTitle,
    LucideMail,
    LucideMessageCircle,
    LucidePhone,
    Stagger,
    StaggerItem,
  ],
  host: { class: 'block', role: 'img', 'aria-label': 'The Acme inbox, with an email, a chat and a phone call in one list' },
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Inbox</div>
        <div t0CardDescription>3 open conversations</div>
      </div>
      <div t0CardContent t0Stagger class="flex flex-col gap-2">
        @for (row of rows; track row.name) {
          <div t0StaggerItem t0InView class="motion-reveal">
            <div t0Item variant="outline" size="sm" class="flex-nowrap">
              <div t0ItemMedia variant="icon">
                @switch (row.channel) {
                  @case ('email') {
                    <svg lucideMail />
                  }
                  @case ('chat') {
                    <svg lucideMessageCircle />
                  }
                  @case ('phone') {
                    <svg lucidePhone />
                  }
                }
              </div>
              <div t0ItemContent>
                <div t0ItemTitle>{{ row.name }}</div>
                <p t0ItemDescription class="line-clamp-1">{{ row.text }}</p>
              </div>
              <div t0ItemActions>
                <span t0Badge [variant]="row.owner ? 'secondary' : 'outline'">{{ row.owner || 'No owner' }}</span>
              </div>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class InboxPreview {
  protected readonly rows = [
    { name: 'Olivia Martin', channel: 'email', text: 'Can I change the address of my order?', owner: 'Sofia' },
    { name: 'Jackson Lee', channel: 'chat', text: 'The invoice shows the wrong company name.', owner: 'Will' },
    { name: 'Isabella Nguyen', channel: 'phone', text: 'Asks for a call back before 5 pm.', owner: '' },
  ];
}
