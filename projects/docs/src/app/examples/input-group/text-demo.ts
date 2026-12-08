import { Component } from '@angular/core';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-input-group-text-demo',
  imports: [InputGroup, InputGroupAddon, InputGroupInput, InputGroupText, InputGroupTextarea],
  template: `
    <div class="grid w-full max-w-sm gap-6">
      <div t0InputGroup>
        <div t0InputGroupAddon>
          <span t0InputGroupText>$</span>
        </div>
        <input t0InputGroupInput aria-label="Price" placeholder="0.00" />
        <div t0InputGroupAddon align="inline-end">
          <span t0InputGroupText>USD</span>
        </div>
      </div>
      <div t0InputGroup>
        <div t0InputGroupAddon>
          <span t0InputGroupText>https://</span>
        </div>
        <input t0InputGroupInput aria-label="Website" placeholder="example.com" class="pl-0.5!" />
        <div t0InputGroupAddon align="inline-end">
          <span t0InputGroupText>.com</span>
        </div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Username" placeholder="Enter your username" />
        <div t0InputGroupAddon align="inline-end">
          <span t0InputGroupText>&#64;company.com</span>
        </div>
      </div>
      <div t0InputGroup>
        <textarea t0InputGroupTextarea aria-label="Message" placeholder="Enter your message"></textarea>
        <div t0InputGroupAddon align="block-end">
          <span t0InputGroupText class="text-xs text-muted-foreground">120 characters left</span>
        </div>
      </div>
    </div>
  `,
})
export class InputGroupTextDemo {}
