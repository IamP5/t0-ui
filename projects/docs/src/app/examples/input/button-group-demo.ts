import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-input-button-group-demo',
  imports: [Button, ButtonGroup, Field, FieldLabel, Input],
  template: `
    <div t0Field>
      <label t0FieldLabel>Search</label>
      <div t0ButtonGroup>
        <input t0Input placeholder="Type to search..." />
        <button t0Button variant="outline" aria-label="Run search">Search</button>
      </div>
    </div>
  `,
})
export class InputButtonGroupDemo {}
