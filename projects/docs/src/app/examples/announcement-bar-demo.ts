import { Component, signal } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import {
  AnnouncementBar,
  AnnouncementBarClose,
  AnnouncementBarContent,
  AnnouncementBarItem,
} from '@/components/ui/announcement-bar/announcement-bar';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-announcement-bar-demo',
  imports: [AnnouncementBar, AnnouncementBarClose, AnnouncementBarContent, AnnouncementBarItem, Button, ButtonPrimitive],
  host: { class: 'flex w-full flex-col items-center' },
  template: `
    <div t0AnnouncementBar class="mx-auto max-w-2xl" [(open)]="open">
      <div t0AnnouncementBarContent>
        <div t0AnnouncementBarItem>Version 4 is out. <a uiButton href="#announcement-bar">Read what changed</a></div>
        <div t0AnnouncementBarItem>We will be offline on Sunday from 02:00 to 03:00 UTC.</div>
        <div t0AnnouncementBarItem>Invoices have a new place. <a uiButton href="#announcement-bar">Open billing</a></div>
      </div>
      <button t0AnnouncementBarClose></button>
    </div>
    @if (!open()) {
      <button t0Button variant="outline" size="sm" (action)="open.set(true)">Show the bar</button>
    }
  `,
})
export class AnnouncementBarDemo {
  protected readonly open = signal(true);
}
