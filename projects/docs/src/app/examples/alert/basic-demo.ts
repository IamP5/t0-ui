import { Component } from '@angular/core';
import { LucideCircleCheck } from '@lucide/angular';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert/alert';

@Component({
  selector: 'docs-alert-basic-demo',
  imports: [Alert, AlertDescription, AlertTitle, LucideCircleCheck],
  template: `
    <div t0Alert class="max-w-md">
      <svg lucideCircleCheck />
      <div t0AlertTitle>Account updated successfully</div>
      <div t0AlertDescription>
        Your profile information has been saved. Changes will be reflected immediately.
      </div>
    </div>
  `,
})
export class AlertBasicDemo {}
