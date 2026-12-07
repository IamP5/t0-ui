import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card/card';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { NativeSelect, NativeSelectOption, NativeSelectWrapper } from '@/components/ui/native-select/native-select';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 't0-feedback-form',
  imports: [
    Button,
    Card,
    CardContent,
    CardFooter,
    Field,
    FieldGroup,
    FieldLabel,
    NativeSelect,
    NativeSelectOption,
    NativeSelectWrapper,
    Textarea,
  ],
  template: `
    <div t0Card>
      <div t0CardContent>
        <form id="feedback-form" (submit)="$event.preventDefault()">
          <div t0FieldGroup>
            <div t0Field>
              <label t0FieldLabel>Topic</label>
              <div t0NativeSelectWrapper>
                <select t0NativeSelect>
                  @for (topic of topics; track topic.value) {
                    <option t0NativeSelectOption [value]="topic.value">{{ topic.label }}</option>
                  }
                </select>
              </div>
            </div>
            <div t0Field>
              <label t0FieldLabel>Feedback</label>
              <textarea t0Textarea placeholder="Your feedback helps us improve..."></textarea>
            </div>
          </div>
        </form>
      </div>
      <div t0CardFooter>
        <button
          t0Button
          type="submit"
          form="feedback-form"
          aria-label="Submit to the team"
          data-agent-confirm="Sends your feedback to the team"
        >
          Submit
        </button>
      </div>
    </div>
  `,
})
export class FeedbackForm {
  protected readonly topics = [
    { value: '', label: 'Select a topic' },
    { value: 'ai', label: 'AI' },
    { value: 'accounts-and-access-controls', label: 'Accounts and Access Controls' },
    { value: 'billing', label: 'Billing' },
    { value: 'cdn', label: 'CDN (Firewall, Caching)' },
    { value: 'ci-cd', label: 'CI/CD (Builds, Deployments, Environment Variables)' },
    { value: 'dashboard-interface', label: 'Dashboard Interface (Navigation, UI Issues)' },
    { value: 'domains', label: 'Domains' },
    { value: 'frameworks', label: 'Frameworks' },
    { value: 'marketplace-and-integrations', label: 'Marketplace and Integrations' },
    { value: 'observability', label: 'Observability (Observability, Logs, Monitoring)' },
    { value: 'storage', label: 'Storage' },
  ];
}
