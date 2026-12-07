import { Component, computed, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field/field';

const NOTIFICATIONS = [
  {
    id: 'transactions',
    label: 'Transaction alerts',
    description: 'Deposits, withdrawals, and transfers.',
    defaultChecked: true,
  },
  {
    id: 'security',
    label: 'Security alerts',
    description: 'Login attempts and account changes.',
    defaultChecked: true,
  },
  {
    id: 'goals',
    label: 'Goal milestones',
    description: 'Updates at 25%, 50%, 75%, and 100%.',
    defaultChecked: false,
  },
  {
    id: 'market',
    label: 'Market updates',
    description: 'Daily portfolio summary and price alerts.',
    defaultChecked: false,
  },
];

@Component({
  selector: 't0-notification-settings',
  imports: [
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Checkbox,
    Field,
    FieldContent,
    FieldDescription,
    FieldGroup,
    FieldLabel,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Notifications</div>
        <div t0CardDescription>Choose what you want to be notified about.</div>
      </div>
      <div t0CardContent>
        <div t0FieldGroup>
          <div t0Field orientation="horizontal">
            <button
              t0Checkbox
              id="notify-all"
              [checked]="someChecked() ? 'indeterminate' : allChecked()"
              (checkedChange)="selectAll(!!$event)"
            ></button>
            <div t0FieldContent>
              <label t0FieldLabel for="notify-all">Select all</label>
            </div>
          </div>
          @for (n of notifications; track n.id) {
            <div t0Field orientation="horizontal">
              <button
                t0Checkbox
                [id]="'notify-' + n.id"
                [checked]="checked()[n.id]"
                (checkedChange)="toggle(n.id, !!$event)"
              ></button>
              <div t0FieldContent>
                <label t0FieldLabel [for]="'notify-' + n.id">{{ n.label }}</label>
                <p t0FieldDescription>{{ n.description }}</p>
              </div>
            </div>
          }
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button class="w-full" aria-label="Save Preferences for notifications">Save Preferences</button>
      </div>
    </div>
  `,
})
export class NotificationSettings {
  protected readonly notifications = NOTIFICATIONS;
  protected readonly checked = signal<Record<string, boolean>>(
    Object.fromEntries(NOTIFICATIONS.map((n) => [n.id, n.defaultChecked])),
  );
  protected readonly allChecked = computed(() => NOTIFICATIONS.every((n) => this.checked()[n.id]));
  protected readonly someChecked = computed(
    () => NOTIFICATIONS.some((n) => this.checked()[n.id]) && !this.allChecked(),
  );

  protected selectAll(value: boolean): void {
    this.checked.set(Object.fromEntries(NOTIFICATIONS.map((n) => [n.id, value])));
  }

  protected toggle(id: string, value: boolean): void {
    this.checked.update((prev) => ({ ...prev, [id]: value }));
  }
}
