import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Marquee, MarqueeContent, MarqueeToggle } from '@/components/ui/marquee/marquee';

@Component({
  selector: 'docs-marquee-lab',
  imports: [Button, Marquee, MarqueeContent, MarqueeToggle],
  template: `
    <div class="flex flex-col gap-6">
      @for (direction of directions; track direction) {
        <div t0Marquee [direction]="direction" [aria-label]="'Moves ' + direction" [class]="vertical(direction) ? 'h-32' : ''">
          <ng-template t0MarqueeContent>
            @for (city of cities; track city) {
              <span>{{ city }}</span>
            }
          </ng-template>
          <button t0MarqueeToggle [aria-label]="'Pause ' + direction"></button>
        </div>
      }

      <div t0Marquee aria-label="A few short words" gap="4rem">
        <ng-template t0MarqueeContent><span>One</span><span>Two</span></ng-template>
        <button t0MarqueeToggle variant="outline" size="sm" aria-label="Pause two words"></button>
      </div>

      <div t0Marquee defaultPaused aria-label="Starts paused" [fade]="false" class="rounded-lg border py-3 ps-4 pe-2">
        <ng-template t0MarqueeContent>
          @for (city of cities; track city) {
            <span class="text-sm">{{ city }}</span>
          }
        </ng-template>
        <button t0MarqueeToggle aria-label="Pause with no fade"></button>
      </div>

      <div t0Marquee #banner="t0Marquee" hideToggle aria-label="Banner" duration="15s" [(paused)]="paused" class="bg-muted py-2 text-sm">
        <ng-template t0MarqueeContent>
          <span>Free delivery this week</span>
          <span>New arrivals on Friday</span>
          <span>Returns within 30 days</span>
        </ng-template>
      </div>
      @if (banner.state().moving) {
        <button t0Button variant="outline" size="sm" class="w-fit" (action)="paused.set(!paused())">
          {{ paused() ? 'Play banner' : 'Stop banner' }}
        </button>
      }
    </div>
  `,
})
export class MarqueeLab {
  protected readonly directions = ['start', 'end', 'up', 'down'] as const;
  protected readonly cities = ['Amsterdam', 'Bogota', 'Cairo', 'Dakar', 'Edinburgh', 'Florence', 'Geneva', 'Helsinki', 'Istanbul'];
  protected readonly paused = signal(false);

  protected vertical(direction: string) {
    return direction === 'up' || direction === 'down';
  }
}
