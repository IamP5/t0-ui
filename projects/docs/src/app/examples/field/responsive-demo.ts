import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-field-responsive-demo',
  imports: [Button, Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet, Input],
  template: `
    <div class="w-full max-w-lg">
      <form (submit)="$event.preventDefault()">
        <fieldset t0FieldSet>
          <legend t0FieldLegend>Profile</legend>
          <p t0FieldDescription>Fill in your profile information.</p>
          <div t0FieldGroup>
            <div t0Field orientation="responsive">
              <div t0FieldContent>
                <label t0FieldLabel>Name</label>
                <p t0FieldDescription>Provide your full name for identification</p>
              </div>
              <input t0Input placeholder="Evil Rabbit" required />
            </div>
            <div t0Field orientation="responsive">
              <button t0Button type="submit" data-agent-confirm="Submits the profile">Submit</button>
              <button t0Button type="button" variant="outline">Cancel</button>
            </div>
          </div>
        </fieldset>
      </form>
    </div>
  `,
})
export class FieldResponsiveDemo {}
