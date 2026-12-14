import { Component } from '@angular/core';
import { LucideChevronLeft, LucideChevronRight } from '@lucide/angular';
import { AnnouncementBar, AnnouncementBarContent, AnnouncementBarItem } from '@/components/ui/announcement-bar/announcement-bar';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-announcement-bar-manual-demo',
  imports: [AnnouncementBar, AnnouncementBarContent, AnnouncementBarItem, Button, LucideChevronLeft, LucideChevronRight],
  host: { class: 'block w-full' },
  template: `
    <div t0AnnouncementBar #bar="t0AnnouncementBar" [interval]="0" class="mx-auto max-w-2xl">
      <div t0AnnouncementBarContent>
        <div t0AnnouncementBarItem>The office is closed on Monday.</div>
        <div t0AnnouncementBarItem>Lunch is at noon this week.</div>
        <div t0AnnouncementBarItem>The bike shed has a new code.</div>
      </div>
      <button t0Button variant="ghost" size="icon-xs" aria-label="Previous message" (action)="bar.previous()">
        <svg lucideChevronLeft class="rtl:rotate-180" />
      </button>
      <button t0Button variant="ghost" size="icon-xs" aria-label="Next message" (action)="bar.next()">
        <svg lucideChevronRight class="rtl:rotate-180" />
      </button>
    </div>
  `,
})
export class AnnouncementBarManualDemo {}
