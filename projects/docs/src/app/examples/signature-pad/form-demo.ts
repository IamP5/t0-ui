import { Component, computed, signal } from '@angular/core';
import { FormField, FormRoot, form, validate } from '@angular/forms/signals';
import { Button } from '@/components/ui/button/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { SignaturePad, SignaturePadCanvas, SignaturePadClear, type Signature } from '@/components/ui/signature-pad/signature-pad';

@Component({
  selector: 'docs-signature-pad-form-demo',
  imports: [Button, Field, FieldError, FieldGroup, FieldLabel, FormField, FormRoot, Input, SignaturePad, SignaturePadCanvas, SignaturePadClear],
  template: `
    <form class="w-full max-w-sm" [formRoot]="agreement">
      <div t0FieldGroup>
        <div t0Field [invalid]="unsigned()">
          <label t0FieldLabel>Signature</label>
          <div t0SignaturePad [formField]="agreement.signature">
            <canvas t0SignaturePadCanvas></canvas>
            <button t0SignaturePadClear>Clear</button>
          </div>
        </div>
        <div t0Field [invalid]="unsigned()">
          <label t0FieldLabel>Or type your name</label>
          <input t0Input autocomplete="name" [formField]="agreement.name" />
          <p t0FieldError>Sign, or type your name.</p>
        </div>
        <div class="flex items-center gap-3">
          <button t0Button type="submit">Accept the agreement</button>
          <p role="status" class="text-sm text-muted-foreground">{{ accepted() }}</p>
        </div>
      </div>
    </form>
  `,
})
export class SignaturePadFormDemo {
  private readonly model = signal<{ signature: Signature | null; name: string }>({ signature: null, name: '' });
  // One of the two is enough.
  protected readonly agreement = form(
    this.model,
    (path) => validate(path.name, ({ value, valueOf }) => (value().trim() || valueOf(path.signature) ? undefined : { kind: 'unsigned' })),
    { submission: { action: async () => this.accepted.set(this.model().signature ? 'Signed by hand.' : 'Signed as ' + this.model().name + '.') } },
  );
  protected readonly unsigned = computed(() => this.agreement.name().touched() && this.agreement.name().invalid());
  protected readonly accepted = signal('');
}
