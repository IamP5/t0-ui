import { Component } from '@angular/core';
import { Button } from '../../../create/generated/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../../create/generated/ui/card/card';
import { Checkbox } from '../../../create/generated/ui/checkbox/checkbox';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from '../../../create/generated/ui/field/field';

const NOTIFICATIONS = [
  { id: 'transactions', label: 'Transaction alerts', description: 'Deposits, withdrawals, and transfers.', defaultChecked: true },
  { id: 'security', label: 'Security alerts', description: 'Login attempts and account changes.', defaultChecked: true },
  { id: 'goals', label: 'Goal milestones', description: 'Updates at 25%, 50%, 75%, and 100%.', defaultChecked: false },
  { id: 'market', label: 'Market updates', description: 'Daily portfolio summary and price alerts.', defaultChecked: false },
];

// Upstream's app/(app)/(root)/cards/notification-settings.tsx.
@Component({
  selector: 'docs-landing-notification-settings',
  imports: [Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Checkbox, Field, FieldContent, FieldDescription, FieldGroup, FieldLabel],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Notifications</div>
        <div t0CardDescription>Choose which email and push alerts you want to receive.</div>
      </div>
      <div t0CardContent>
        <div t0FieldGroup>
          @for (n of notifications; track n.id) {
            <div t0Field orientation="horizontal">
              <button t0Checkbox [id]="'notify-' + n.id" [defaultChecked]="n.defaultChecked"></button>
              <div t0FieldContent>
                <label t0FieldLabel [for]="'notify-' + n.id">{{ n.label }}</label>
                <p t0FieldDescription>{{ n.description }}</p>
              </div>
            </div>
          }
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button class="w-full">Save Preferences</button>
      </div>
    </div>
  `,
})
export class LandingNotificationSettings {
  protected readonly notifications = NOTIFICATIONS;
}
