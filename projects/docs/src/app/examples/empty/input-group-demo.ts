import { Component } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty/empty';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';
import { Kbd } from '@/components/ui/kbd/kbd';

@Component({
  selector: 'docs-empty-input-group-demo',
  imports: [
    ButtonPrimitive,
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyTitle,
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    Kbd,
    LucideSearch,
  ],
  template: `
    <div t0Empty>
      <div t0EmptyHeader>
        <div t0EmptyTitle>404 - Not Found</div>
        <div t0EmptyDescription>
          The page you're looking for doesn't exist. Try searching for what you need below.
        </div>
      </div>
      <div t0EmptyContent>
        <div t0InputGroup class="sm:w-3/4">
          <input t0InputGroupInput aria-label="Search pages" placeholder="Try searching for pages..." />
          <div t0InputGroupAddon><svg lucideSearch /></div>
          <div t0InputGroupAddon align="inline-end"><kbd t0Kbd>/</kbd></div>
        </div>
        <div t0EmptyDescription>Need help? <a uiButton href="#">Contact support</a></div>
      </div>
    </div>
  `,
})
export class EmptyInputGroupDemo {}
