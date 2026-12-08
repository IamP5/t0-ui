import { Component } from '@angular/core';
import { LucideBot, LucideChevronDown } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover/popover';
import { Textarea } from '@/components/ui/textarea/textarea';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-button-group-popover-demo',
  imports: [
    Button,
    ButtonGroup,
    Field,
    FieldDescription,
    FieldLabel,
    LucideBot,
    LucideChevronDown,
    Popover,
    PopoverContent,
    PopoverDescription,
    PopoverHeader,
    PopoverTitle,
    PopoverTrigger,
    PopupLazy,
    Textarea,
  ],
  template: `
    <div t0ButtonGroup>
      <button t0Button variant="outline"><svg lucideBot /> Copilot</button>
      <ng-container t0Popover>
        <button t0PopoverTrigger variant="outline" size="icon" aria-label="Open Popover"><svg lucideChevronDown /></button>
        <div t0PopoverContent align="end" class="rounded-xl text-sm">
          <ng-container *t0PopupLazy>
            <div t0PopoverHeader>
              <h2 t0PopoverTitle>Start a new task with Copilot</h2>
              <p t0PopoverDescription>Describe your task in natural language.</p>
            </div>
            <div t0Field>
              <label t0FieldLabel for="task" class="sr-only has-[>[data-slot=field]]:w-full">Task Description</label>
              <textarea t0Textarea id="task" placeholder="I need to..." class="resize-none"></textarea>
              <p t0FieldDescription>Copilot will open a pull request for review.</p>
            </div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class ButtonGroupPopoverDemo {}
