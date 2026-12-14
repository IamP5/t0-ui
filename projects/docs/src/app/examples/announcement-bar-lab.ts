import { Component, signal } from '@angular/core';
import { LucideInfo } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import {
  AnnouncementBar,
  AnnouncementBarClose,
  AnnouncementBarContent,
  AnnouncementBarItem,
  AnnouncementBarPause,
} from '@/components/ui/announcement-bar/announcement-bar';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-announcement-bar-lab',
  imports: [
    AnnouncementBar,
    AnnouncementBarClose,
    AnnouncementBarContent,
    AnnouncementBarItem,
    AnnouncementBarPause,
    Button,
    ButtonPrimitive,
    LucideInfo,
  ],
  template: `
    <div class="flex flex-col gap-4">
      @for (variant of variants; track variant) {
        @for (align of aligns; track align) {
          <div t0AnnouncementBar [variant]="variant" [align]="align" [aria-label]="variant + ' at the ' + align">
            <div t0AnnouncementBarContent>
              <div t0AnnouncementBarItem>
                <svg lucideInfo />Messages at the {{ align }}.
                <a uiButton href="#lab" [attr.aria-label]="'Details of ' + variant + ' ' + align">Details</a>
              </div>
              <div t0AnnouncementBarItem>
                A longer message that needs two lines on a phone, so the bar is as high as this one all the time.
              </div>
            </div>
            <button t0AnnouncementBarPause [aria-label]="'Pause ' + variant + ' ' + align"></button>
            <button t0AnnouncementBarClose [aria-label]="'Close ' + variant + ' ' + align"></button>
          </div>
        }
      }

      <div t0AnnouncementBar aria-label="One message with no buttons">
        <div t0AnnouncementBarContent><div t0AnnouncementBarItem>One message with no buttons.</div></div>
      </div>

      <div t0AnnouncementBar defaultPaused interval="2000" aria-label="Starts paused" class="rounded-none border-x-0">
        <div t0AnnouncementBarContent>
          <div t0AnnouncementBarItem>Starts paused.</div>
          <div t0AnnouncementBarItem>Two seconds each.</div>
        </div>
        <button t0AnnouncementBarPause size="icon-sm" class="border-border" aria-label="Pause with a border"></button>
      </div>

      <div t0AnnouncementBar [(open)]="open" [(item)]="item" [interval]="0" variant="primary" aria-label="Bound to the page">
        <div t0AnnouncementBarContent>
          <div t0AnnouncementBarItem value="one">The first message.</div>
          <div t0AnnouncementBarItem value="two">The second message.</div>
        </div>
        <button t0AnnouncementBarClose aria-label="Close the bound bar"></button>
      </div>
      <div class="flex gap-2">
        <button t0Button variant="outline" size="sm" (action)="open.set(!open())">{{ open() ? 'Hide it' : 'Bring it back' }}</button>
        <button t0Button variant="outline" size="sm" (action)="item.set(item() === 'one' ? 'two' : 'one')">Swap the text</button>
      </div>
    </div>
  `,
})
export class AnnouncementBarLab {
  protected readonly variants = ['default', 'primary'] as const;
  protected readonly aligns = ['center', 'start'] as const;
  protected readonly open = signal(true);
  protected readonly item = signal('one');
}
