import { Component, signal } from '@angular/core';
import { LucideCircleCheck, LucideClock, LucideTriangleExclamationPoint } from '@lucide/angular';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert/alert';
import { Button } from '@/components/ui/button/button';

const STATES = [
  { id: 'checking', title: 'Checking your domain', text: 'This can take a few minutes.' },
  { id: 'missing', title: 'We found no DNS record', text: 'Add the record at your provider, then try again.' },
  { id: 'connected', title: 'Your domain is connected', text: 'Visitors now reach your site at example.com.' },
];

@Component({
  selector: 'docs-alert-status-demo',
  imports: [
    Alert,
    AlertDescription,
    AlertTitle,
    Button,
    LucideCircleCheck,
    LucideClock,
    LucideTriangleExclamationPoint,
  ],
  template: `
    <div class="grid w-full max-w-md justify-items-start gap-4">
      <!-- The sera style draws a bar with ::after, which changes color with the text. -->
      <div
        t0Alert
        role="status"
        class="motion-effects [&::after]:transition-[background-color] [&::after]:duration-motion-effects [&::after]:ease-motion-effects"
        [variant]="status() === 'missing' ? 'destructive' : 'default'"
      >
        <svg lucideClock [class]="icon" [attr.data-ending-style]="status() === 'checking' ? null : ''" />
        <svg lucideTriangleExclamationPoint [class]="icon" [attr.data-ending-style]="status() === 'missing' ? null : ''" />
        <svg lucideCircleCheck [class]="icon" [attr.data-ending-style]="status() === 'connected' ? null : ''" />
        <div t0AlertTitle>
          <span class="motion-swap items-start justify-items-start">
            @for (state of states; track state.id) {
              <span [attr.inert]="state.id === status() ? null : ''">{{ state.title }}</span>
            }
          </span>
        </div>
        <div t0AlertDescription class="motion-effects">
          <span class="motion-swap items-start justify-items-start">
            @for (state of states; track state.id) {
              <span [attr.inert]="state.id === status() ? null : ''">{{ state.text }}</span>
            }
          </span>
        </div>
      </div>
      <button t0Button variant="outline" size="sm" (action)="next()">Next status</button>
    </div>
  `,
})
export class AlertStatusDemo {
  protected readonly states = STATES;
  protected readonly status = signal('checking');
  // The icons share one cell. The `!` is there because the alert gives each icon a row of its own.
  protected readonly icon = 'col-start-1 row-start-1! motion-effects motion-zoom';

  protected next() {
    const at = STATES.findIndex((state) => state.id === this.status());
    this.status.set(STATES[(at + 1) % STATES.length]!.id);
  }
}
