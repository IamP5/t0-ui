import { Component } from '@angular/core';
import { LucideCircleExclamationPoint } from '@lucide/angular';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert/alert';

@Component({
  selector: 'docs-alert-destructive-demo',
  imports: [Alert, AlertDescription, AlertTitle, LucideCircleExclamationPoint],
  template: `
    <div t0Alert variant="destructive" class="max-w-md">
      <svg lucideCircleExclamationPoint />
      <div t0AlertTitle>Payment failed</div>
      <div t0AlertDescription>
        Your payment could not be processed. Please check your payment method and try again.
      </div>
    </div>
  `,
})
export class AlertDestructiveDemo {}
