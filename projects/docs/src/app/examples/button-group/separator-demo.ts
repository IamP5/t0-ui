import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup, ButtonGroupSeparator } from '@/components/ui/button-group/button-group';

@Component({
  selector: 'docs-button-group-separator-demo',
  imports: [Button, ButtonGroup, ButtonGroupSeparator],
  template: `
    <div t0ButtonGroup>
      <button t0Button variant="secondary" size="sm">Copy</button>
      <div t0ButtonGroupSeparator orientation="vertical"></div>
      <button t0Button variant="secondary" size="sm">Paste</button>
    </div>
  `,
})
export class ButtonGroupSeparatorDemo {}
