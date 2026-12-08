import { Component } from '@angular/core';
import { LucideTriangleExclamationPoint } from '@lucide/angular';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert/alert';

@Component({
  selector: 'docs-alert-colors-demo',
  imports: [Alert, AlertDescription, AlertTitle, LucideTriangleExclamationPoint],
  template: `
    <div
      t0Alert
      class="max-w-md border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-50"
    >
      <svg lucideTriangleExclamationPoint />
      <div t0AlertTitle>Your subscription will expire in 3 days.</div>
      <div t0AlertDescription>
        Renew now to avoid service interruption or upgrade to a paid plan to continue using the service.
      </div>
    </div>
  `,
})
export class AlertColorsDemo {}
