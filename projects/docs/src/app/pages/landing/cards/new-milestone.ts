import { Component } from '@angular/core';
import { Button } from '../../../create/generated/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../../create/generated/ui/card/card';
import { Field, FieldGroup, FieldLabel } from '../../../create/generated/ui/field/field';
import { Input } from '../../../create/generated/ui/input/input';

// Upstream's app/(app)/(root)/cards/new-milestone.tsx.
@Component({
  selector: 'docs-landing-new-milestone',
  imports: [Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Field, FieldGroup, FieldLabel, Input],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Set a new milestone</div>
        <div t0CardDescription>Define your financial target and we'll help you pace your savings.</div>
      </div>
      <div t0CardContent>
        <div t0FieldGroup>
          <div t0Field>
            <label t0FieldLabel for="goal-name">Goal Name</label>
            <input t0Input id="goal-name" placeholder="e.g. New Car, Home Downpayment" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div t0Field>
              <label t0FieldLabel for="target-amount">Target Amount</label>
              <input t0Input id="target-amount" defaultValue="$15,000" />
            </div>
            <div t0Field>
              <label t0FieldLabel for="target-date">Target Date</label>
              <input t0Input id="target-date" defaultValue="Dec 2025" />
            </div>
          </div>
        </div>
      </div>
      <div t0CardFooter class="flex-col gap-2">
        <button t0Button class="w-full">Create Goal</button>
        <button t0Button variant="outline" class="w-full">Cancel</button>
      </div>
    </div>
  `,
})
export class LandingNewMilestone {}
