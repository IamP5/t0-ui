import { Component } from '@angular/core';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from '@/components/ui/field/field';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';

@Component({
  selector: 'docs-field-choice-card-demo',
  imports: [Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet, FieldTitle, Radio, RadioGroup],
  template: `
    <div t0FieldGroup class="w-full max-w-xs">
      <fieldset t0FieldSet>
        <legend t0FieldLegend variant="label">Compute Environment</legend>
        <p t0FieldDescription>Select the compute environment for your cluster.</p>
        <div t0RadioGroup aria-label="Compute Environment" defaultValue="kubernetes">
          <label t0FieldLabel>
            <div t0Field orientation="horizontal">
              <div t0FieldContent>
                <div t0FieldTitle>Kubernetes</div>
                <p t0FieldDescription>Run GPU workloads on a K8s cluster.</p>
              </div>
              <button t0Radio value="kubernetes"></button>
            </div>
          </label>
          <label t0FieldLabel>
            <div t0Field orientation="horizontal">
              <div t0FieldContent>
                <div t0FieldTitle>Virtual Machine</div>
                <p t0FieldDescription>Access a cluster to run GPU workloads.</p>
              </div>
              <button t0Radio value="vm"></button>
            </div>
          </label>
        </div>
      </fieldset>
    </div>
  `,
})
export class FieldChoiceCardDemo {}
