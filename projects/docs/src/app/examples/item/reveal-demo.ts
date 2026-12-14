import { Component } from '@angular/core';
import { LucideCreditCard, LucideKeyRound, LucideMail, LucideUserPlus } from '@lucide/angular';
import { InView, Stagger, StaggerItem } from '@/lib/in-view';
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item/item';

// `t0Item` has the transition of its colors, so the reveal goes on an element around it.
@Component({
  selector: 'docs-item-reveal-demo',
  imports: [
    InView,
    Item,
    ItemContent,
    ItemDescription,
    ItemGroup,
    ItemMedia,
    ItemTitle,
    LucideCreditCard,
    LucideKeyRound,
    LucideMail,
    LucideUserPlus,
    Stagger,
    StaggerItem,
  ],
  template: `
    <div t0ItemGroup t0Stagger class="max-w-sm">
      @for (event of events; track event.title) {
        <div role="listitem" t0StaggerItem t0InView class="motion-reveal">
          <div t0Item variant="outline">
            <div t0ItemMedia variant="icon">
              @switch (event.icon) {
                @case ('member') {
                  <svg lucideUserPlus />
                }
                @case ('key') {
                  <svg lucideKeyRound />
                }
                @case ('card') {
                  <svg lucideCreditCard />
                }
                @default {
                  <svg lucideMail />
                }
              }
            </div>
            <div t0ItemContent>
              <div t0ItemTitle>{{ event.title }}</div>
              <p t0ItemDescription>{{ event.time }}</p>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ItemRevealDemo {
  protected readonly events = [
    { icon: 'member', title: 'Grace joined the team', time: '2 minutes ago' },
    { icon: 'key', title: 'A new API key was created', time: '1 hour ago' },
    { icon: 'card', title: 'The invoice for May was paid', time: 'Yesterday' },
    { icon: 'mail', title: 'The weekly report was sent', time: 'Monday' },
  ];
}
