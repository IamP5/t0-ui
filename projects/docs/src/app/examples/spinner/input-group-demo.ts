import { Component } from '@angular/core';
import { LucideArrowUp } from '@lucide/angular';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,
} from '@/components/ui/input-group/input-group';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-spinner-input-group-demo',
  imports: [InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, InputGroupTextarea, LucideArrowUp, Spinner],
  template: `
    <div class="flex w-full max-w-md flex-col gap-4">
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Message" placeholder="Send a message..." disabled />
        <div t0InputGroupAddon align="inline-end">
          <svg t0Spinner />
        </div>
      </div>
      <div t0InputGroup>
        <textarea t0InputGroupTextarea aria-label="Message to validate" placeholder="Send a message..." disabled></textarea>
        <div t0InputGroupAddon align="block-end">
          <svg t0Spinner aria-hidden="true" /> Validating...
          <button t0InputGroupButton variant="default" class="ml-auto" aria-label="Send">
            <svg lucideArrowUp />
          </button>
        </div>
      </div>
    </div>
  `,
})
export class SpinnerInputGroupDemo {}
