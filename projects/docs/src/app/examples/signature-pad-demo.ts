import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { SignaturePad, SignaturePadCanvas, SignaturePadClear } from '@/components/ui/signature-pad/signature-pad';

@Component({
  selector: 'docs-signature-pad-demo',
  imports: [Button, Field, FieldGroup, FieldLabel, Input, SignaturePad, SignaturePadCanvas, SignaturePadClear],
  template: `
    <div t0FieldGroup class="w-full max-w-sm">
      <div t0Field>
        <label t0FieldLabel>Signature</label>
        <div t0SignaturePad>
          <canvas t0SignaturePadCanvas></canvas>
          <button t0SignaturePadClear>Clear</button>
        </div>
      </div>
      <div t0Field>
        <label t0FieldLabel>Or type your name</label>
        <input t0Input autocomplete="name" />
      </div>
      <button t0Button class="self-start">Accept</button>
    </div>
  `,
})
export class SignaturePadDemo {}
