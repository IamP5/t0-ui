import { Component } from '@angular/core';
import { Field, FieldContent, FieldError, FieldLabel } from '@/components/ui/field/field';
import { Label } from '@/components/ui/label/label';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-switch-lab',
  imports: [Field, FieldContent, FieldError, FieldLabel, Label, Switch],
  template: `
    <div class="flex flex-col gap-6">
      <div class="flex flex-wrap items-center gap-6">
        <label t0Label><button t0Switch></button> Wi-Fi</label>
        <label t0Label><button t0Switch defaultChecked></button> Bluetooth</label>
        <label t0Label><button t0Switch size="sm"></button> Hotspot</label>
        <label t0Label><button t0Switch size="sm" defaultChecked></button> Location</label>
      </div>
      <div class="flex flex-wrap items-center gap-6">
        <label t0Label><button t0Switch disabled></button> Roaming</label>
        <label t0Label><button t0Switch disabled defaultChecked></button> Security alerts</label>
        <label t0Label><button t0Switch readOnly defaultChecked></button> Encrypted backups</label>
        <label t0Label><button t0Switch required></button> Usage reports</label>
      </div>
      <div t0Field orientation="horizontal" [invalid]="true" class="max-w-sm">
        <div t0FieldContent>
          <label t0FieldLabel>Two-factor sign-in</label>
          <p t0FieldError [match]="true">Turn this on to continue.</p>
        </div>
        <button t0Switch></button>
      </div>
    </div>
  `,
})
export class SwitchLab {}
