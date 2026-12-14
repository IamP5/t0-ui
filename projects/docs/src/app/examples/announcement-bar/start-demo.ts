import { Component } from '@angular/core';
import { LucideTriangleExclamationPoint } from '@lucide/angular';
import {
  AnnouncementBar,
  AnnouncementBarClose,
  AnnouncementBarContent,
  AnnouncementBarItem,
} from '@/components/ui/announcement-bar/announcement-bar';

@Component({
  selector: 'docs-announcement-bar-start-demo',
  imports: [AnnouncementBar, AnnouncementBarClose, AnnouncementBarContent, AnnouncementBarItem, LucideTriangleExclamationPoint],
  host: { class: 'block w-full' },
  template: `
    <div t0AnnouncementBar align="start" class="mx-auto max-w-2xl">
      <div t0AnnouncementBarContent>
        <div t0AnnouncementBarItem>
          <svg lucideTriangleExclamationPoint />Your trial ends in three days. Add a card to keep your projects.
        </div>
      </div>
      <button t0AnnouncementBarClose></button>
    </div>
  `,
})
export class AnnouncementBarStartDemo {}
