import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-field-shake-demo',
  imports: [Button, Field, FieldError, FieldGroup, FieldLabel, Input],
  template: `
    <form t0FieldGroup class="max-w-xs" (submit)="submit($event)">
      <div t0Field [invalid]="refused()" [shake]="refusals()">
        <label t0FieldLabel>Workspace name</label>
        <input t0Input name="workspace" autocomplete="off" defaultValue="acme" (valueChange)="refused.set(false)" />
        <p t0FieldError>That name is taken. Try another.</p>
      </div>
      <div t0Field>
        <button t0Button type="submit">Create workspace</button>
      </div>
    </form>
  `,
})
export class FieldShakeDemo {
  protected readonly refused = signal(false);
  protected readonly refusals = signal(0);

  protected submit(event: SubmitEvent): void {
    event.preventDefault();
    const name = new FormData(event.target as HTMLFormElement).get('workspace');
    if (name !== 'acme') return;
    this.refused.set(true);
    this.refusals.update((count) => count + 1);
  }
}
