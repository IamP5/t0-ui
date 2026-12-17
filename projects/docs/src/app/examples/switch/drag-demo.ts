import { Component } from '@angular/core';
import { createSwitchController } from '@ui-sdk/angular/switch';
import { Button } from '@/components/ui/button/button';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-switch-drag-demo',
  imports: [Button, Field, FieldLabel, Switch],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-4">
      <div t0Field orientation="horizontal">
        <label t0FieldLabel>Airplane mode</label>
        <button t0Switch name="switch-airplane" [controller]="airplane"></button>
      </div>
      <div t0Field orientation="horizontal">
        <label t0FieldLabel>Wi-Fi</label>
        <button t0Switch name="switch-wifi" defaultChecked></button>
      </div>
      <button t0Button variant="outline" size="sm" class="self-start" (click)="airplane.toggle()">Toggle airplane mode</button>
    </div>
  `,
})
export class SwitchDragDemo {
  protected readonly airplane = createSwitchController();
}
