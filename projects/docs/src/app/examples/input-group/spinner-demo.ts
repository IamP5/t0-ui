import { Component } from '@angular/core';
import { LucideLoader } from '@lucide/angular';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group/input-group';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-input-group-spinner-demo',
  imports: [InputGroup, InputGroupAddon, InputGroupInput, InputGroupText, LucideLoader, Spinner],
  template: `
    <div class="grid w-full max-w-sm gap-4">
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Searching" placeholder="Searching..." />
        <div t0InputGroupAddon align="inline-end">
          <svg t0Spinner />
        </div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Processing" placeholder="Processing..." />
        <div t0InputGroupAddon>
          <svg t0Spinner />
        </div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Saving changes" placeholder="Saving changes..." />
        <div t0InputGroupAddon align="inline-end">
          <span t0InputGroupText>Saving...</span>
          <svg t0Spinner />
        </div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Refreshing data" placeholder="Refreshing data..." />
        <div t0InputGroupAddon>
          <svg lucideLoader class="animate-spin" />
        </div>
        <div t0InputGroupAddon align="inline-end">
          <span t0InputGroupText class="text-muted-foreground">Please wait...</span>
        </div>
      </div>
    </div>
  `,
})
export class InputGroupSpinnerDemo {}
