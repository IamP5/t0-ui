import { Component } from '@angular/core';
import { CopyButton } from '@/components/ui/copy-button/copy-button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-copy-button-input-demo',
  imports: [CopyButton, InputGroup, InputGroupAddon, InputGroupInput],
  template: `
    <div t0InputGroup class="w-full max-w-sm">
      <input #field t0InputGroupInput readonly aria-label="Webhook address" [value]="address" />
      <div t0InputGroupAddon align="inline-end">
        <button
          t0CopyButton
          variant="ghost"
          size="icon-xs"
          aria-label="Copy it"
          [value]="address"
          (copyError)="field.select()"
        ></button>
      </div>
    </div>
  `,
})
export class CopyButtonInputDemo {
  protected readonly address = 'https://example.com/hooks/T0182';
}
