// The form that the Signal Forms guide builds, as the last snippet of its Form section writes it, with a width for the frame.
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
  selector: 'docs-signal-forms-bug-report-demo',
  imports: [Button, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FormField, FormRoot, Input, Textarea],
  template: `
    <form class="w-full max-w-md" [formRoot]="report">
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
export class SignalFormsBugReportDemo {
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
