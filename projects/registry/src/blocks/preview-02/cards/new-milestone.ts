import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 't0-new-milestone',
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
            <label t0FieldLabel>Goal Name</label>
            <input t0Input placeholder="e.g. New Car, Home Downpayment" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div t0Field>
              <label t0FieldLabel>Target Amount</label>
              <input t0Input defaultValue="$15,000" />
            </div>
            <div t0Field>
              <label t0FieldLabel>Target Date</label>
              <input t0Input defaultValue="Dec 2025" />
            </div>
          </div>
        </div>
      </div>
      <div t0CardFooter class="flex-col gap-2">
        <button t0Button class="w-full">Create Goal</button>
        <button t0Button variant="outline" class="w-full" aria-label="Cancel new milestone">Cancel</button>
      </div>
    </div>
  `,
})
export class NewMilestone {}
