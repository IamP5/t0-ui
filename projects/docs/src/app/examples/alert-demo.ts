import { Component } from '@angular/core';
import { LucideCircleCheck, LucideInfo } from '@lucide/angular';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert/alert';

@Component({
  selector: 'docs-alert-demo',
  imports: [Alert, AlertDescription, AlertTitle, LucideCircleCheck, LucideInfo],
  template: `
    <div class="grid w-full max-w-md items-start gap-4">
      <div t0Alert role="alert">
        <svg lucideCircleCheck />
        <div t0AlertTitle>Payment successful</div>
        <div t0AlertDescription>
          Your payment of $29.99 has been processed. A receipt has been sent to your email address.
        </div>
      </div>
      <div t0Alert role="alert">
        <svg lucideInfo />
        <div t0AlertTitle>New feature available</div>
        <div t0AlertDescription>
          We've added dark mode support. You can enable it in your account settings.
        </div>
      </div>
    </div>
  `,
})
export class AlertDemo {}
