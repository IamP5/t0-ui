import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormField, disabled, email, form, required } from '@angular/forms/signals';
import { Badge } from '@/components/ui/badge/badge';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';
import { Separator } from '@/components/ui/separator/separator';
import { Switch } from '@/components/ui/switch/switch';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'app-forms-lab',
  imports: [
    Badge,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Checkbox,
    Field,
    FieldContent,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSet,
    FormField,
    Input,
    JsonPipe,
    Label,
    Separator,
    Switch,
    Textarea,
  ],
  template: `
    <div class="mx-auto flex max-w-xl flex-col gap-8 p-8">
      <h1 class="text-2xl font-semibold">Forms lab</h1>

      <div t0Card>
        <div t0CardHeader>
          <div t0CardTitle>Notifications</div>
          <div t0CardDescription>A Signal Form bound with [formField].</div>
          <div t0CardAction><span t0Badge variant="secondary">Beta</span></div>
        </div>
        <div t0CardContent>
          <div t0FieldGroup>
            <div t0Field [invalid]="showError(settings.email)">
              <label t0FieldLabel>Email</label>
              <input t0Input id="lab-email" type="email" [formField]="settings.email" placeholder="you@example.com" />
              <p t0FieldDescription>We send receipts here.</p>
              <p t0FieldError>Enter a valid email address.</p>
            </div>
            <div t0Field orientation="horizontal">
              <div t0FieldContent>
                <label t0FieldLabel>Marketing email</label>
                <p t0FieldDescription>Product news, once a month.</p>
              </div>
              <button t0Switch id="lab-marketing" [formField]="settings.marketing" (beforeCheckedChange)="lastSource.set($event.source)"></button>
            </div>
            <div t0Field orientation="horizontal">
              <button t0Checkbox id="lab-terms" [formField]="settings.terms"></button>
              <label t0FieldLabel>Accept the terms</label>
            </div>
            <div t0Field>
              <label t0FieldLabel>Bio</label>
              <textarea t0Textarea [formField]="settings.bio" placeholder="A few words"></textarea>
            </div>
            <div t0Field orientation="horizontal">
              <button t0Switch id="lab-lock" [formField]="settings.locked"></button>
              <label t0FieldLabel>Lock email (disables the email field)</label>
            </div>
          </div>
        </div>
        <div t0CardFooter class="justify-between text-xs">
          <output id="lab-model">{{ model() | json }}</output>
          <span>source: {{ lastSource() }}</span>
        </div>
      </div>

      <div t0Separator></div>

      <fieldset t0FieldSet>
        <legend t0FieldLegend>States</legend>
        <div t0Field [invalid]="true">
          <label t0FieldLabel>Invalid input</label>
          <input t0Input id="lab-invalid" defaultValue="not an email" />
          <p t0FieldError>This needs to be an email.</p>
        </div>
        <div t0Field disabled>
          <label t0FieldLabel>Disabled input</label>
          <input t0Input defaultValue="read me" />
        </div>
        <div class="flex items-center gap-6">
          <label t0Label><button t0Switch id="lab-sw-off"></button> Off</label>
          <label t0Label><button t0Switch id="lab-sw-on" defaultChecked></button> On</label>
          <label t0Label><button t0Switch size="sm" defaultChecked></button> Small</label>
          <label t0Label><button t0Switch disabled defaultChecked></button> Disabled</label>
        </div>
        <div class="flex items-center gap-6">
          <label t0Label><button t0Checkbox id="lab-cb-on" defaultChecked></button> Checked</label>
          <label t0Label><button t0Checkbox defaultChecked="indeterminate"></button> Mixed</label>
          <label t0Label><button t0Checkbox disabled></button> Disabled</label>
          <div t0Field [invalid]="true" orientation="horizontal" class="w-auto">
            <button t0Checkbox id="lab-cb-invalid"></button>
            <label t0FieldLabel>Invalid</label>
          </div>
        </div>
      </fieldset>

      <div class="flex h-5 items-center gap-3 text-sm">
        <span>Left</span><div t0Separator orientation="vertical"></div><span>Right</span>
      </div>

      <div class="flex flex-wrap gap-2">
        <span t0Badge>Default</span>
        <span t0Badge variant="secondary">Secondary</span>
        <span t0Badge variant="destructive">Destructive</span>
        <span t0Badge variant="outline">Outline</span>
        <span t0Badge variant="ghost">Ghost</span>
        <a t0Badge variant="link" href="/lab/forms">Link</a>
      </div>
    </div>
  `,
})
export class FormsLab {
  readonly model = signal({ email: '', marketing: false, terms: false, bio: '', locked: false });
  readonly settings = form(this.model, (path) => {
    required(path.email);
    email(path.email);
    disabled(path.email, ({ valueOf }) => valueOf(path.locked));
  });
  readonly lastSource = signal('none');

  showError(field: typeof this.settings.email): boolean | undefined {
    const state = field();
    return state.invalid() && state.touched() ? true : undefined;
  }
}
