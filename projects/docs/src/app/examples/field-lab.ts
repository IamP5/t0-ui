import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormField, disabled, email, form, required } from '@angular/forms/signals';
import { Button } from '@/components/ui/button/button';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Switch } from '@/components/ui/switch/switch';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'docs-field-lab',
  imports: [
    Button,
    Checkbox,
    Field,
    FieldContent,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSeparator,
    FieldSet,
    FieldTitle,
    FormField,
    Input,
    JsonPipe,
    Switch,
    Textarea,
  ],
  template: `
    <div class="mx-auto flex max-w-xl flex-col gap-8">
      <div t0FieldGroup>
        <div t0Field [invalid]="showError(settings.email)">
          <label t0FieldLabel>Email</label>
          <input t0Input type="email" [formField]="settings.email" placeholder="you@example.com" />
          <p t0FieldDescription>We send receipts here.</p>
          <p t0FieldError>Enter a valid email address.</p>
        </div>
        <div t0Field orientation="horizontal">
          <div t0FieldContent>
            <label t0FieldLabel>Marketing email</label>
            <p t0FieldDescription>Product news, once a month.</p>
          </div>
          <button t0Switch [formField]="settings.marketing" (beforeCheckedChange)="lastSource.set($event.source)"></button>
        </div>
        <div t0Field orientation="horizontal">
          <button t0Checkbox [formField]="settings.terms"></button>
          <label t0FieldLabel>Accept the terms</label>
        </div>
        <div t0Field>
          <label t0FieldLabel>Bio</label>
          <textarea t0Textarea [formField]="settings.bio" placeholder="A few words"></textarea>
        </div>
        <div t0Field orientation="horizontal">
          <button t0Switch [formField]="settings.locked"></button>
          <label t0FieldLabel>Lock email (disables the email field)</label>
        </div>
        <div class="flex justify-between text-xs">
          <output>{{ model() | json }}</output>
          <span>source: {{ lastSource() }}</span>
        </div>
      </div>

      <fieldset t0FieldSet>
        <legend t0FieldLegend>States</legend>
        <div t0Field [invalid]="true">
          <label t0FieldLabel>Invalid input</label>
          <input t0Input defaultValue="not an email" />
          <p t0FieldError>This needs to be an email.</p>
        </div>
        <div t0Field [invalid]="refusals() > 0" [shake]="refusals()">
          <div class="flex items-center justify-between">
            <label t0FieldLabel>Refused input</label>
            <span class="text-sm">refused {{ refusals() }} times</span>
          </div>
          <input t0Input defaultValue="taken" />
          <p t0FieldError>This is taken.</p>
        </div>
        <div class="flex gap-2">
          <button t0Button variant="outline" (click)="refusals.set(refusals() + 1)">Refuse the value</button>
          <button t0Button variant="outline" (click)="refusals.set(0)">Clear the refusal</button>
        </div>
        <div t0Field disabled>
          <label t0FieldLabel>Disabled input</label>
          <input t0Input defaultValue="read me" />
        </div>
      </fieldset>

      <fieldset t0FieldSet>
        <legend t0FieldLegend variant="label">Compute environment</legend>
        <p t0FieldDescription>A legend with the label variant, over two choice cards.</p>
        <div t0FieldGroup>
          <label t0FieldLabel>
            <div t0Field orientation="horizontal">
              <div t0FieldContent>
                <div t0FieldTitle>Kubernetes</div>
                <p t0FieldDescription>Run GPU workloads on a cluster.</p>
              </div>
              <button t0Checkbox [defaultChecked]="true"></button>
            </div>
          </label>
          <label t0FieldLabel>
            <div t0Field orientation="horizontal">
              <div t0FieldContent>
                <div t0FieldTitle>Virtual machine</div>
                <p t0FieldDescription>Run on one machine you manage.</p>
              </div>
              <button t0Checkbox></button>
            </div>
          </label>
          <div t0FieldSeparator>Or continue with</div>
          <div t0Field orientation="responsive">
            <div t0FieldContent>
              <label t0FieldLabel>Project name</label>
              <p t0FieldDescription>Responsive: a column in a narrow group, a row in a wide one.</p>
            </div>
            <input t0Input placeholder="atlas" />
          </div>
          <div t0FieldSeparator></div>
          <div t0Field>
            <label t0FieldLabel>Region</label>
            <input t0Input placeholder="eu-west-1" />
            <p t0FieldDescription>Vertical is the default.</p>
          </div>
        </div>
      </fieldset>
    </div>
  `,
})
export class FieldLab {
  readonly model = signal({ email: '', marketing: false, terms: false, bio: '', locked: false });
  readonly settings = form(this.model, (path) => {
    required(path.email);
    email(path.email);
    disabled(path.email, ({ valueOf }) => valueOf(path.locked));
  });
  readonly lastSource = signal('none');
  readonly refusals = signal(0);

  showError(field: typeof this.settings.email): boolean | undefined {
    const state = field();
    return state.invalid() && state.touched() ? true : undefined;
  }
}
