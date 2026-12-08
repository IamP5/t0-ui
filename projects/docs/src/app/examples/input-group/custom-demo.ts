import { Component } from '@angular/core';
import { Textarea } from '@ui-sdk/angular/textarea';
import { InputGroup, InputGroupAddon, InputGroupButton } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-input-group-custom-demo',
  imports: [InputGroup, InputGroupAddon, InputGroupButton, Textarea],
  template: `
    <div class="grid w-full max-w-sm gap-6">
      <div t0InputGroup>
        <textarea
          uiTextarea
          autoResize
          aria-label="Message"
          class="flex field-sizing-content min-h-16 w-full resize-none rounded-md bg-transparent px-3 py-2.5 text-base transition-[color,box-shadow] outline-none md:text-sm"
          placeholder="Autoresize textarea..."
        ></textarea>
        <div t0InputGroupAddon align="block-end">
          <button t0InputGroupButton class="ml-auto" size="sm" variant="default">Submit</button>
        </div>
      </div>
    </div>
  `,
})
export class InputGroupCustomDemo {}
