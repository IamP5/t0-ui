import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Field } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-label-lab',
  imports: [Checkbox, Field, Input, Label, Switch],
  template: `
    <div class="mx-auto grid max-w-sm gap-4">
      <div class="flex gap-2">
        <button t0Checkbox id="label-lab-news"></button>
        <label t0Label for="label-lab-news">Beside a checkbox</label>
      </div>
      <div class="flex gap-2">
        <button t0Checkbox id="label-lab-locked" disabled></button>
        <label t0Label for="label-lab-locked">Next to a disabled checkbox</label>
      </div>
      <label t0Label><button t0Checkbox></button> Around a checkbox</label>
      <label t0Label><button t0Switch></button> Around a switch</label>
      <label t0Label><button t0Switch disabled></button> Wrapping a disabled switch</label>
      <div class="grid gap-2">
        <label t0Label for="label-lab-name">Above an input</label>
        <input t0Input id="label-lab-name" />
      </div>
      <div t0Field disabled>
        <label t0Label for="label-lab-city">In a disabled field</label>
        <input t0Input id="label-lab-city" />
      </div>
      <label t0Label class="text-base">With a user class</label>
    </div>
  `,
})
export class LabelLab {}
