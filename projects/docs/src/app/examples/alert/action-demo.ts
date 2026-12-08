import { Component } from '@angular/core';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert/alert';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-alert-action-demo',
  imports: [Alert, AlertAction, AlertDescription, AlertTitle, Button],
  template: `
    <div t0Alert class="max-w-md">
      <div t0AlertTitle>Dark mode is now available</div>
      <div t0AlertDescription>Enable it under your profile settings to get started.</div>
      <div t0AlertAction>
        <button t0Button size="xs" variant="default">Enable</button>
      </div>
    </div>
  `,
})
export class AlertActionDemo {}
