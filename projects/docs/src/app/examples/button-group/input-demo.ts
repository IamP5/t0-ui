import { Component } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-button-group-input-demo',
  imports: [Button, ButtonGroup, Input, LucideSearch],
  template: `
    <div t0ButtonGroup>
      <input t0Input aria-label="Keywords" placeholder="Search..." />
      <button t0Button variant="outline" aria-label="Search"><svg lucideSearch /></button>
    </div>
  `,
})
export class ButtonGroupInputDemo {}
