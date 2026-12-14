import { Component, signal } from '@angular/core';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { Button } from '@/components/ui/button/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field/field';
import { Rating } from '@/components/ui/rating/rating';

@Component({
  selector: 'docs-rating-field-demo',
  imports: [Button, Field, FieldDescription, FieldError, FieldLabel, FormField, FormRoot, Rating],
  template: `
    <form class="flex w-full max-w-xs flex-col gap-4" [formRoot]="review">
      <div t0Field [invalid]="review.stay().touched() && review.stay().invalid()">
        <label t0FieldLabel>Rate your stay</label>
        <div t0Rating [formField]="review.stay"></div>
        <p t0FieldDescription>Other guests see your score.</p>
        <p t0FieldError>Pick a score.</p>
      </div>
      <div class="flex items-center gap-3">
        <button t0Button type="submit">Send review</button>
        <p role="status" class="text-sm text-muted-foreground">{{ sent() ? 'Sent: ' + sent() + ' of 5' : '' }}</p>
      </div>
    </form>
  `,
})
export class RatingFieldDemo {
  private readonly model = signal<{ stay: number | null }>({ stay: null });
  protected readonly review = form(this.model, (path) => required(path.stay), {
    submission: { action: async (field) => this.sent.set(field.stay().value()) },
  });
  protected readonly sent = signal<number | null>(null);
}
