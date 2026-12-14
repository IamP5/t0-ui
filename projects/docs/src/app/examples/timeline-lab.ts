import { Component } from '@angular/core';
import { LucideCheck, LucideGitMerge, LucideRocket } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from '@/components/ui/timeline/timeline';

@Component({
  selector: 'docs-timeline-lab',
  imports: [
    Button,
    LucideCheck,
    LucideGitMerge,
    LucideRocket,
    Timeline,
    TimelineConnector,
    TimelineDescription,
    TimelineItem,
    TimelineMarker,
    TimelineTime,
    TimelineTitle,
  ],
  template: `
    <div class="flex flex-col gap-10">
      @for (variant of variants; track variant) {
        <div class="flex flex-wrap gap-10">
          <div t0Timeline [variant]="variant" [attr.aria-label]="'Column ' + variant" class="w-60">
            @for (status of statuses; track status) {
              <div t0TimelineItem [status]="status">
                <div t0TimelineMarker>
                  @if (variant === 'icon' && status === 'complete') {
                    <svg lucideCheck />
                  }
                </div>
                <div t0TimelineConnector></div>
                <div t0TimelineTitle>Status {{ status ?? 'none' }}</div>
                <time t0TimelineTime datetime="2026-11-10">Nov 10</time>
                <div t0TimelineDescription>The marker shows the status to the eye alone.</div>
              </div>
            }
          </div>
          <div
            t0Timeline
            orientation="horizontal"
            [loop]="false"
            [variant]="variant"
            [attr.aria-label]="'Row ' + variant"
            class="min-w-60 flex-1"
          >
            @for (status of statuses; track status) {
              <div t0TimelineItem [status]="status">
                <div t0TimelineMarker>
                  @if (variant === 'icon' && status === 'complete') {
                    <svg lucideCheck />
                  }
                </div>
                <div t0TimelineConnector></div>
                <div t0TimelineTitle>{{ status ?? 'none' }}</div>
                <time t0TimelineTime datetime="2026-11-10">Nov 10</time>
              </div>
            }
          </div>
        </div>
      }

      <div class="flex flex-wrap gap-10">
        <div t0Timeline variant="icon" aria-label="Icons and a link" class="w-60">
          <div t0TimelineItem>
            <div t0TimelineMarker><svg lucideRocket /></div>
            <div t0TimelineConnector></div>
            <div class="flex items-baseline justify-between gap-2">
              <div t0TimelineTitle>A title that takes more than one line of the column</div>
              <time t0TimelineTime datetime="2026-11-10T14:32" class="shrink-0">2:32 PM</time>
            </div>
          </div>
          <div t0TimelineItem>
            <div t0TimelineMarker><svg lucideGitMerge /></div>
            <div t0TimelineConnector></div>
            <div t0TimelineTitle>Merged</div>
            <div t0TimelineDescription>The branch is gone.</div>
            <a t0Button variant="link" size="sm" href="#merged" class="self-start px-0">Open the pull request</a>
          </div>
        </div>
        <div t0Timeline dir="rtl" lang="ar" aria-label="النشاط" class="w-60">
          <div t0TimelineItem status="complete">
            <div t0TimelineMarker></div>
            <div t0TimelineConnector></div>
            <div t0TimelineTitle>تم النشر</div>
            <div t0TimelineDescription>الإصدار متاح الآن.</div>
          </div>
          <div t0TimelineItem status="current">
            <div t0TimelineMarker></div>
            <div t0TimelineConnector></div>
            <div t0TimelineTitle>قيد المراجعة</div>
          </div>
        </div>
        <div t0Timeline variant="icon" orientation="horizontal" dir="rtl" lang="ar" aria-label="الخطة" class="w-60">
          <div t0TimelineItem status="complete">
            <div t0TimelineMarker><svg lucideCheck /></div>
            <div t0TimelineConnector></div>
            <div t0TimelineTitle>البداية</div>
          </div>
          <div t0TimelineItem status="upcoming">
            <div t0TimelineMarker></div>
            <div t0TimelineConnector></div>
            <div t0TimelineTitle>الإطلاق</div>
          </div>
        </div>
        <div t0Timeline variant="icon" aria-label="Larger space" class="w-60 [--timeline-gap:--spacing(10)] [--timeline-marker:--spacing(8)]">
          @for (step of [1, 2]; track step) {
            <div t0TimelineItem>
              <div t0TimelineMarker>{{ step }}</div>
              <div t0TimelineConnector></div>
              <div t0TimelineTitle>Numbered step {{ step }}</div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class TimelineLab {
  protected readonly variants = ['default', 'icon'] as const;
  protected readonly statuses = [undefined, 'complete', 'current', 'upcoming'] as const;
}
