import { Component, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { MorphSelectContent } from '@/components/ui/morph-select/morph-select';
import { Select, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';

@Component({
  selector: 'docs-morph-select-form-demo',
  imports: [Field, FieldDescription, FieldLabel, FormField, MorphSelectContent, Select, SelectItem, SelectTrigger, SelectValue],
  template: `
    <div t0Field class="w-full max-w-xs">
      <label t0FieldLabel>Role</label>
      <ng-container t0Select [formField]="invite.role" placeholder="Select a role">
        <button t0SelectTrigger class="w-full"><span t0SelectValue></span></button>
        <div t0MorphSelectContent>
          <div class="p-1">
            @for (role of roles; track role) {
              <div t0SelectItem [value]="role">{{ role }}</div>
            }
          </div>
        </div>
      </ng-container>
      <p t0FieldDescription>What the person may do in this workspace.</p>
    </div>
  `,
})
export class MorphSelectFormDemo {
  protected readonly roles = ['Viewer', 'Editor', 'Owner'];
  protected readonly invite = form(signal({ role: null as string | null }), (path) => required(path.role));
}
