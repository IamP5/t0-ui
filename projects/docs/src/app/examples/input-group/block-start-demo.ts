import { Component } from '@angular/core';
import { LucideCopy, LucideFileCode } from '@lucide/angular';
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
  selector: 'docs-input-group-block-start-demo',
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
    LucideCopy,
    LucideFileCode,
  ],
  template: `
    <div t0FieldGroup class="max-w-sm">
      <div t0Field>
        <label t0FieldLabel>Input</label>
        <div t0InputGroup class="h-auto">
          <input t0InputGroupInput placeholder="Enter your name" />
          <div t0InputGroupAddon align="block-start">
            <span t0InputGroupText>Full Name</span>
          </div>
        </div>
        <p t0FieldDescription>Header positioned above the input.</p>
      </div>
      <div t0Field>
        <label t0FieldLabel>Textarea</label>
        <div t0InputGroup>
          <textarea t0InputGroupTextarea placeholder="console.log('Hello, world!');" class="font-mono text-sm"></textarea>
          <div t0InputGroupAddon align="block-start">
            <svg lucideFileCode class="text-muted-foreground" />
            <span t0InputGroupText class="font-mono">script.js</span>
            <button t0InputGroupButton size="icon-xs" class="ml-auto">
              <svg lucideCopy />
              <span class="sr-only">Copy</span>
            </button>
          </div>
        </div>
        <p t0FieldDescription>Header positioned above the textarea.</p>
      </div>
    </div>
  `,
})
export class InputGroupBlockStartDemo {}
