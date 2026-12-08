---
title: Signal Forms
description: Build forms in Angular using Signal Forms and the Field part.
---

This guide builds forms with [Signal Forms](https://angular.dev/guide/forms/signals/overview), Angular's forms API on signals, and the `Field` part of t0-ui for layout and accessibility.

## Demo

The Field demo binds its first input, Name on Card, to a Signal Form. Focus it and leave it empty to see the error.

::preview name="field" hideCode previewClass="h-auto"

## Approach

This form leverages Signal Forms for state and validation. We'll build it with the `t0Field` part, which gives you **complete flexibility over the markup and styling**.

- Uses Signal Forms' `form()` for state, with the values kept in a signal you own.
- Validation rules are functions in the schema, such as `required` and `minLength`.
- `[formField]` binds a control to its field, both ways.
- `t0Field` names the control after its label and describes it with its description and its error.
- Every form control of t0-ui works with `[formField]`: `t0Input`, `t0Textarea`, the inputs of `t0InputGroup`, `t0Checkbox`, `t0Switch`, `t0RadioGroup`, `t0Select`, `t0NativeSelect`, `t0Combobox`, `t0Slider`, `t0ToggleGroup` and `t0OTPInput`.

## Anatomy

Here's a basic example of a field bound with `[formField]`.

```angular-html showLineNumbers
<div t0Field [invalid]="report.title().touched() && report.title().invalid()">
  <label t0FieldLabel>Bug Title</label>
  <input t0Input placeholder="Login button not working on mobile" [formField]="report.title" />
  <p t0FieldDescription>Provide a concise title for your bug report.</p>
  <p t0FieldError>{{ report.title().errors()[0]?.message }}</p>
</div>
```

`t0FieldError` shows only while the field is invalid, so `[invalid]` decides when the message appears. Here it waits until the user has left the control once.

## Form

### Create a form model

We'll start by defining the shape of our form with a TypeScript type and a signal that holds its values.

```ts showLineNumbers title="bug-report-form.ts"
import { signal } from '@angular/core';

interface BugReport {
  title: string;
  description: string;
}

readonly model = signal<BugReport>({ title: '', description: '' });
```

### Set up the form

Next, we'll create the form with `form()`, pass it the model and a schema with the validation rules, and give it a submit action.

```ts showLineNumbers title="bug-report-form.ts"
import { form, maxLength, minLength, required } from '@angular/forms/signals';

readonly report = form(
  this.model,
  (path) => {
    required(path.title, { message: 'Bug title is required.' });
    minLength(path.title, 5, { message: 'Bug title must be at least 5 characters.' });
    maxLength(path.title, 32, { message: 'Bug title must be at most 32 characters.' });
    required(path.description, { message: 'Description is required.' });
    minLength(path.description, 20, { message: 'Description must be at least 20 characters.' });
    maxLength(path.description, 100, { message: 'Description must be at most 100 characters.' });
  },
  {
    submission: {
      action: async (field) => {
        this.submitted.set(field().value());
      },
    },
  },
);
```

### Build the form

We can now build the form with the `Field` parts. `[formRoot]` on the `<form>` runs the action on submit, and only while every field is valid.

```ts showLineNumbers title="bug-report-form.ts"
import { Component, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, minLength, required } from '@angular/forms/signals';
import { Button } from '@/components/ui/button/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Textarea } from '@/components/ui/textarea/textarea';

interface BugReport {
  title: string;
  description: string;
}

@Component({
  selector: 'app-bug-report-form',
  imports: [Button, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FormField, FormRoot, Input, Textarea],
  template: `
    <form [formRoot]="report">
      <div t0FieldGroup>
        <div t0Field [invalid]="report.title().touched() && report.title().invalid()">
          <label t0FieldLabel>Bug Title</label>
          <input t0Input placeholder="Login button not working on mobile" autocomplete="off" [formField]="report.title" />
          <p t0FieldError>{{ report.title().errors()[0]?.message }}</p>
        </div>
        <div t0Field [invalid]="report.description().touched() && report.description().invalid()">
          <label t0FieldLabel>Description</label>
          <textarea t0Textarea placeholder="I'm having an issue with the login button on mobile." class="min-h-24 resize-none" [formField]="report.description"></textarea>
          <p t0FieldDescription>Include steps to reproduce, expected behavior, and what actually happened.</p>
          <p t0FieldError>{{ report.description().errors()[0]?.message }}</p>
        </div>
        <div t0Field orientation="horizontal">
          <button t0Button type="button" variant="outline" (action)="reset()">Reset</button>
          <button t0Button type="submit">Submit</button>
        </div>
      </div>
    </form>
  `,
})
export class BugReportForm {
  readonly model = signal<BugReport>({ title: '', description: '' });
  readonly submitted = signal<BugReport | null>(null);

  readonly report = form(
    this.model,
    (path) => {
      required(path.title, { message: 'Bug title is required.' });
      minLength(path.title, 5, { message: 'Bug title must be at least 5 characters.' });
      maxLength(path.title, 32, { message: 'Bug title must be at most 32 characters.' });
      required(path.description, { message: 'Description is required.' });
      minLength(path.description, 20, { message: 'Description must be at least 20 characters.' });
      maxLength(path.description, 100, { message: 'Description must be at most 100 characters.' });
    },
    {
      submission: {
        action: async (field) => {
          this.submitted.set(field().value());
        },
      },
    },
  );

  reset(): void {
    this.report().reset({ title: '', description: '' });
  }
}
```

### Done

That's it. You now have a fully accessible form with client-side validation.

When you submit the form, the `action` receives the form with the values in it. If the values are invalid, the action does not run, every field is marked touched, and the errors show.

## Validation

### Client-side Validation

The rules live in the schema function you pass to `form()`. Signal Forms ships `required`, `minLength`, `maxLength`, `min`, `max`, `email` and `pattern`, and `validate` takes a function of your own that returns an error or `undefined`:

```ts showLineNumbers
import { form, required, validate } from '@angular/forms/signals';

readonly prefs = form(this.model, (path) => {
  required(path.language, { message: 'Select a language.' });
  validate(path.terms, ({ value }) => (value() ? undefined : { kind: 'terms', message: 'You must accept the terms.' }));
});
```

### Validation Modes

Signal Forms checks every rule whenever a value changes. You decide when an error shows by what you pass to `[invalid]` on the field.

| Mode | `[invalid]` | When the error shows |
| --- | --- | --- |
| On blur | `field().touched() && field().invalid()` | After the user leaves the control once, or after a submit. |
| On change | `field().dirty() && field().invalid()` | As soon as the user changes the value. |
| Always | `field().invalid()` | From the first render. |

Every control marks its field touched when focus leaves it. The parts do this with the `FormTouch` directive of `@/lib/form-touch`, which gives the control the `touch` output that `[formField]` listens for. A radio group or a toggle group marks its field touched when focus leaves the whole group.

## Displaying Errors

Display errors next to the field using `t0FieldError`. A field's `errors()` is a list of errors, each with the `message` you gave its rule. Show the first, or all of them:

```angular-html showLineNumbers
<div t0Field [invalid]="report.title().touched() && report.title().invalid()">
  <label t0FieldLabel>Bug Title</label>
  <input t0Input [formField]="report.title" />
  <div t0FieldError>
    <ul class="ml-4 flex list-disc flex-col gap-1">
      @for (error of report.title().errors(); track error.kind) {
        <li>{{ error.message }}</li>
      }
    </ul>
  </div>
</div>
```

`t0Field` sets `aria-invalid` on the control and adds the error to its description, so a screen reader reads the message with the control.

## Working with Different Field Types

### Input

- For input fields, bind `[formField]` on the `input[t0Input]`.
- Native attributes such as `type`, `placeholder` and `autocomplete` stay on the element.

```angular-html showLineNumbers
<div t0Field [invalid]="report.title().touched() && report.title().invalid()">
  <label t0FieldLabel>Bug Title</label>
  <input t0Input placeholder="Login button not working on mobile" autocomplete="off" [formField]="report.title" />
  <p t0FieldError>{{ report.title().errors()[0]?.message }}</p>
</div>
```

### Textarea

- For textarea fields, bind `[formField]` on the `textarea[t0Textarea]`.

```angular-html showLineNumbers
<div t0Field [invalid]="report.description().touched() && report.description().invalid()">
  <label t0FieldLabel>Description</label>
  <textarea t0Textarea class="min-h-24 resize-none" [formField]="report.description"></textarea>
  <p t0FieldDescription>Include steps to reproduce, expected behavior, and what actually happened.</p>
  <p t0FieldError>{{ report.description().errors()[0]?.message }}</p>
</div>
```

### Select

- For select fields, bind `[formField]` on the `t0Select` container. The field's value is the `value` of the chosen item, or `null` when nothing is chosen.
- `[items]` gives `t0SelectValue` the label of each value.

```angular-html showLineNumbers
<div t0Field [invalid]="prefs.language().touched() && prefs.language().invalid()">
  <label t0FieldLabel>Spoken Language</label>
  <ng-container t0Select [items]="languages" placeholder="Select" [formField]="prefs.language">
    <button t0SelectTrigger><span t0SelectValue></span></button>
    <div t0SelectContent>
      <ng-container *t0PopupLazy>
        @for (language of languages; track language.value) {
          <div t0SelectItem [value]="language.value">{{ language.label }}</div>
        }
      </ng-container>
    </div>
  </ng-container>
  <p t0FieldError>{{ prefs.language().errors()[0]?.message }}</p>
</div>
```

### Checkbox

- For a checkbox, bind `[formField]` on the `button[t0Checkbox]` to a `boolean` field.
- Put the checkbox and its label in a horizontal `t0Field`, so a click on the label toggles it.

```angular-html showLineNumbers
<div t0Field orientation="horizontal" [invalid]="prefs.terms().touched() && prefs.terms().invalid()">
  <button t0Checkbox [formField]="prefs.terms"></button>
  <div t0FieldContent>
    <label t0FieldLabel class="font-normal">Accept the terms and conditions</label>
    <p t0FieldError>{{ prefs.terms().errors()[0]?.message }}</p>
  </div>
</div>
```

### Radio Group

- For radio groups, bind `[formField]` on the `t0RadioGroup`. Its value is the `value` of the checked radio.
- Name the group with `aria-label`, or wrap it in a `fieldset[t0FieldSet]` with a legend.

```angular-html showLineNumbers
<fieldset t0FieldSet>
  <legend t0FieldLegend variant="label">Plan</legend>
  <div t0RadioGroup aria-label="Plan" [formField]="prefs.plan">
    <div t0Field orientation="horizontal">
      <button t0Radio value="starter"></button>
      <label t0FieldLabel class="font-normal">Starter</label>
    </div>
    <div t0Field orientation="horizontal">
      <button t0Radio value="pro"></button>
      <label t0FieldLabel class="font-normal">Pro</label>
    </div>
  </div>
</fieldset>
```

### Switch

- For switches, bind `[formField]` on the `button[t0Switch]` to a `boolean` field.

```angular-html showLineNumbers
<div t0Field orientation="horizontal">
  <div t0FieldContent>
    <label t0FieldLabel>Marketing emails</label>
    <p t0FieldDescription>Receive emails about new products and features.</p>
  </div>
  <button t0Switch [formField]="prefs.marketing"></button>
</div>
```

### Complex Forms

Here is a form with a select, a radio group, a checkbox and a switch. Each control is bound with `[formField]`, and the form saves only once a language is chosen and the terms are accepted.

```ts showLineNumbers title="preferences-form.ts"
import { Component, signal } from '@angular/core';
import { FormField, FormRoot, form, required, validate } from '@angular/forms/signals';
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
  FieldSet,
} from '@/components/ui/field/field';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { Switch } from '@/components/ui/switch/switch';
import { PopupLazy } from '@/lib/popup';

interface Preferences {
  language: string | null;
  plan: string | null;
  terms: boolean;
  marketing: boolean;
}

@Component({
  selector: 'app-preferences-form',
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
    FieldSet,
    FormField,
    FormRoot,
    PopupLazy,
    Radio,
    RadioGroup,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Switch,
  ],
  template: `
    <form [formRoot]="prefs">
      <div t0FieldGroup>
        <div t0Field [invalid]="prefs.language().touched() && prefs.language().invalid()">
          <label t0FieldLabel>Spoken Language</label>
          <ng-container t0Select [items]="languages" placeholder="Select" [formField]="prefs.language">
            <button t0SelectTrigger><span t0SelectValue></span></button>
            <div t0SelectContent>
              <ng-container *t0PopupLazy>
                @for (language of languages; track language.value) {
                  <div t0SelectItem [value]="language.value">{{ language.label }}</div>
                }
              </ng-container>
            </div>
          </ng-container>
          <p t0FieldError>{{ prefs.language().errors()[0]?.message }}</p>
        </div>

        <fieldset t0FieldSet>
          <legend t0FieldLegend variant="label">Plan</legend>
          <div t0RadioGroup aria-label="Plan" [formField]="prefs.plan">
            <div t0Field orientation="horizontal">
              <button t0Radio value="starter"></button>
              <label t0FieldLabel class="font-normal">Starter</label>
            </div>
            <div t0Field orientation="horizontal">
              <button t0Radio value="pro"></button>
              <label t0FieldLabel class="font-normal">Pro</label>
            </div>
          </div>
        </fieldset>

        <div t0Field orientation="horizontal" [invalid]="prefs.terms().touched() && prefs.terms().invalid()">
          <button t0Checkbox [formField]="prefs.terms"></button>
          <div t0FieldContent>
            <label t0FieldLabel class="font-normal">Accept the terms and conditions</label>
            <p t0FieldError>{{ prefs.terms().errors()[0]?.message }}</p>
          </div>
        </div>

        <div t0Field orientation="horizontal">
          <div t0FieldContent>
            <label t0FieldLabel>Marketing emails</label>
            <p t0FieldDescription>Receive emails about new products and features.</p>
          </div>
          <button t0Switch [formField]="prefs.marketing"></button>
        </div>

        <button t0Button type="submit">Save</button>
      </div>
    </form>
  `,
})
export class PreferencesForm {
  readonly languages = [
    { label: 'English', value: 'en' },
    { label: 'Spanish', value: 'es' },
    { label: 'French', value: 'fr' },
  ];

  readonly model = signal<Preferences>({ language: null, plan: 'starter', terms: false, marketing: false });
  readonly saved = signal<Preferences | null>(null);

  readonly prefs = form(
    this.model,
    (path) => {
      required(path.language, { message: 'Select a language.' });
      validate(path.terms, ({ value }) => (value() ? undefined : { kind: 'terms', message: 'You must accept the terms.' }));
    },
    {
      submission: {
        action: async (field) => {
          this.saved.set(field().value());
        },
      },
    },
  );
}
```

## Resetting the Form

Use `reset()` on the form to clear its touched and dirty state. Pass it a value to set the model back at the same time.

```angular-html
<button t0Button type="button" variant="outline" (action)="reset()">Reset</button>
```

```ts
reset(): void {
  this.report().reset({ title: '', description: '' });
}
```

## Array Fields

Signal Forms gives an array in the model a field for each item. This example manages a list of email addresses.

### Using applyEach

`applyEach` gives every item of an array the same rules. `validate` on the array itself checks the whole list.

```ts showLineNumbers
import { applyEach, email, form, required, validate } from '@angular/forms/signals';

interface Contact {
  emails: { address: string }[];
}

readonly model = signal<Contact>({ emails: [{ address: '' }] });

readonly contact = form(this.model, (path) => {
  validate(path.emails, ({ value }) =>
    value().length > 5 ? { kind: 'too-many', message: 'You can add up to 5 email addresses.' } : undefined,
  );
  applyEach(path.emails, (item) => {
    required(item.address, { message: 'Enter an email address.' });
    email(item.address, { message: 'Enter a valid email address.' });
  });
});
```

### Array Field Structure

Loop over the array field with `@for`. Each item is a field with its own fields, so bind each control to the item's field.

```angular-html showLineNumbers
<fieldset t0FieldSet>
  <legend t0FieldLegend variant="label">Email Addresses</legend>
  <p t0FieldDescription>Add up to 5 email addresses where we can contact you.</p>
  <div t0FieldGroup>
    @for (item of contact.emails; track item; let i = $index) {
      <div t0Field orientation="horizontal" [invalid]="item.address().touched() && item.address().invalid()">
        <input t0Input type="email" placeholder="name@example.com" [attr.aria-label]="'Email ' + (i + 1)" [formField]="item.address" />
        @if (contact.emails().value().length > 1) {
          <button t0Button type="button" variant="ghost" size="icon" [attr.aria-label]="'Remove email ' + (i + 1)" (action)="remove(i)">✕</button>
        }
      </div>
    }
    <button t0Button type="button" variant="outline" size="sm" (action)="add()" [disabled]="contact.emails().value().length >= 5">Add Email Address</button>
  </div>
  <p t0FieldError>{{ contact.emails().errors()[0]?.message }}</p>
</fieldset>
```

### Adding Items

Add an item by updating the model. The form gives the new item its fields and its rules.

```ts
add(): void {
  this.model.update(({ emails }) => ({ emails: [...emails, { address: '' }] }));
}
```

### Removing Items

Remove an item the same way. The other items keep their values, and each input stays bound to its own item.

```ts
remove(index: number): void {
  this.model.update(({ emails }) => ({ emails: emails.filter((_, i) => i !== index) }));
}
```

### Array Validation

The rule on the array checks its length, and the rules in `applyEach` check each address. The array's own error shows in the `t0FieldError` under the list, and each address shows as invalid on its own input.
