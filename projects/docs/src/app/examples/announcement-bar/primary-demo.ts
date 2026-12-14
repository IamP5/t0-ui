import { Component } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import {
  AnnouncementBar,
  AnnouncementBarClose,
  AnnouncementBarContent,
  AnnouncementBarItem,
} from '@/components/ui/announcement-bar/announcement-bar';

@Component({
  selector: 'docs-announcement-bar-primary-demo',
  imports: [AnnouncementBar, AnnouncementBarClose, AnnouncementBarContent, AnnouncementBarItem, ButtonPrimitive],
  host: { class: 'block w-full' },
  template: `
    <div t0AnnouncementBar variant="primary" class="rounded-none border-x-0">
      <div t0AnnouncementBarContent>
        <div t0AnnouncementBarItem>Free delivery until Friday. <a uiButton href="#primary">See the terms</a></div>
        <div t0AnnouncementBarItem>The autumn collection is here. <a uiButton href="#primary">Have a look</a></div>
      </div>
      <button t0AnnouncementBarClose></button>
    </div>
  `,
})
export class AnnouncementBarPrimaryDemo {}
