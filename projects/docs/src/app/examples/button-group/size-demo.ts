import { Component } from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';

// Upstream's three rows each read "Button" and "Group". Each name here adds its row's size, so an
// agent can tell the nine buttons apart (K5).
@Component({
  selector: 'docs-button-group-size-demo',
  imports: [Button, ButtonGroup, LucidePlus],
  template: `
    <div class="flex flex-col items-start gap-8">
      <div t0ButtonGroup>
        <button t0Button variant="outline" size="sm">Small</button>
        <button t0Button variant="outline" size="sm" aria-label="Button, sm">Button</button>
        <button t0Button variant="outline" size="sm" aria-label="Group, sm">Group</button>
        <button t0Button variant="outline" size="icon-sm" aria-label="Add, sm"><svg lucidePlus /></button>
      </div>
      <div t0ButtonGroup>
        <button t0Button variant="outline">Default</button>
        <button t0Button variant="outline" aria-label="Button, md">Button</button>
        <button t0Button variant="outline" aria-label="Group, md">Group</button>
        <button t0Button variant="outline" size="icon" aria-label="Add, md"><svg lucidePlus /></button>
      </div>
      <div t0ButtonGroup>
        <button t0Button variant="outline" size="lg">Large</button>
        <button t0Button variant="outline" size="lg" aria-label="Button, lg">Button</button>
        <button t0Button variant="outline" size="lg" aria-label="Group, lg">Group</button>
        <button t0Button variant="outline" size="icon-lg" aria-label="Add, lg"><svg lucidePlus /></button>
      </div>
    </div>
  `,
})
export class ButtonGroupSizeDemo {}
