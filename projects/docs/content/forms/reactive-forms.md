---
title: Reactive Forms
description: Build forms in Angular using Reactive Forms with the parts that sit on native controls.
---

:::callout variant="warning"
Reactive Forms and `ngModel` work only with `t0Input`, `t0Textarea`, `t0NativeSelect` and the inputs of `t0InputGroup`. The other controls ship no `ControlValueAccessor`, so `[formControl]`, `formControlName` and `ngModel` do nothing on them. Use [Signal Forms](/docs/forms/signal-forms) for a form with a checkbox, a switch, a radio group or a select.
:::

## Approach

[Reactive Forms](https://angular.dev/guide/forms/reactive-forms) keeps the values in `FormControl` and `FormGroup` objects. Angular connects a control to a native `input`, `textarea` or `select` element with its own value accessors, and the parts above are directives on those elements, so the accessors find them.

- `formControlName`, `[formControl]` and `[(ngModel)]` read and write the value of the element.
- Disabling the control disables the element.
- `t0Field` lays out the label, the description and the error, as it does for any control.

## Anatomy

```angular-html showLineNumbers
<div t0Field [invalid]="email.touched && email.invalid">
  <label t0FieldLabel>Email</label>
  <input t0Input type="email" formControlName="email" />
  <p t0FieldError>Enter a valid email address.</p>
</div>
```

## Form

### Build the form

```ts showLineNumbers title="newsletter-form.ts"
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from '@/components/ui/button/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'app-newsletter-form',
  imports: [Button, Field, FieldError, FieldGroup, FieldLabel, Input, ReactiveFormsModule, Textarea],
  template: `
    <form [formGroup]="signup" (ngSubmit)="save()">
      <div t0FieldGroup>
        <div t0Field [invalid]="email.touched && email.invalid">
          <label t0FieldLabel>Email</label>
          <input t0Input type="email" formControlName="email" />
          <p t0FieldError>Enter a valid email address.</p>
        </div>
        <div t0Field>
          <label t0FieldLabel>Topics</label>
          <textarea t0Textarea formControlName="topics"></textarea>
        </div>
        <button t0Button type="submit">Subscribe</button>
      </div>
    </form>
  `,
})
export class NewsletterForm {
  readonly signup = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    topics: new FormControl('', { nonNullable: true }),
  });
  readonly email = this.signup.controls.email;
  saved: { email: string; topics: string } | null = null;

  save(): void {
    if (this.signup.valid) this.saved = this.signup.getRawValue();
  }
}
```

### Done

The form group follows every keystroke, and setting a value on the group writes it back into the inputs.

## Validation

Validators such as `Validators.required` and `Validators.email` run on the control. Pass the state you want to `[invalid]` on the field, such as `control.touched && control.invalid`, to decide when the error shows.

## Displaying Errors

`t0FieldError` shows its content while the field is invalid. Write the message for each error yourself, for example with `control.hasError('email')`.

## Working with Different Field Types

### Input

`formControlName`, `[formControl]` and `[(ngModel)]` work on `input[t0Input]`.

With `[formControl]`, every typed edit reaches the control, even one that `(beforeValueChange)` cancels. To refuse edits, use Signal Forms with `[formField]`, or bind `[value]` and `(valueChange)`.

### Textarea

They work on `textarea[t0Textarea]` the same way.

### Native Select

They work on `select[t0NativeSelect]`, through Angular's own accessor for `select`:

```angular-html showLineNumbers
<select t0NativeSelect [formControl]="size">
  <option t0NativeSelectOption value="s">Small</option>
  <option t0NativeSelectOption value="l">Large</option>
</select>
```

### Other Controls

`t0Checkbox`, `t0Switch`, `t0RadioGroup`, `t0Select`, `t0Combobox`, `t0Slider`, `t0ToggleGroup` and `t0OTPInput` are not native controls and do not support Reactive Forms or `ngModel`. Bind them with `[formField]` from Signal Forms, or with their own two-way bindings, such as `[(checked)]` on a checkbox and `[(value)]` on a select.

## Resetting the Form

Call `reset()` on the group. The inputs follow the values it sets.

```ts
this.signup.reset();
```
