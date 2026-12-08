import { Component } from '@angular/core';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-input-group-block-end-demo',
  imports: [
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
    InputGroupText,
    InputGroupTextarea,
  ],
  template: `
    <div t0FieldGroup class="max-w-sm">
      <div t0Field>
        <label t0FieldLabel>Input</label>
        <div t0InputGroup class="h-auto">
          <input t0InputGroupInput placeholder="Enter amount" />
          <div t0InputGroupAddon align="block-end">
            <span t0InputGroupText>USD</span>
          </div>
        </div>
        <p t0FieldDescription>Footer positioned below the input.</p>
      </div>
      <div t0Field>
        <label t0FieldLabel>Textarea</label>
        <div t0InputGroup>
          <textarea t0InputGroupTextarea placeholder="Write a comment..."></textarea>
          <div t0InputGroupAddon align="block-end">
            <span t0InputGroupText>0/280</span>
            <button t0InputGroupButton variant="default" size="sm" class="ml-auto">Post</button>
          </div>
        </div>
        <p t0FieldDescription>Footer positioned below the textarea.</p>
      </div>
    </div>
  `,
})
export class InputGroupBlockEndDemo {}
