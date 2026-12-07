import { Component, computed, inject } from '@angular/core';
import { PREVIEW_CONTEXT } from '@/blocks/preview-context';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card/card';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { Textarea } from '@/components/ui/textarea/textarea';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 't0-typography-specimen',
  imports: [
    Button,
    Card,
    CardContent,
    CardFooter,
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    Field,
    FieldGroup,
    FieldLabel,
    Input,
    PopupLazy,
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Textarea,
  ],
  template: `
    <div t0Card>
      <div t0CardContent class="flex flex-col gap-2">
        <div class="text-xs font-medium text-muted-foreground uppercase">
          {{ headingLabel() }} - {{ context().font }}
        </div>
        <p class="font-heading text-2xl font-medium">Designing with rhythm and hierarchy.</p>
        <p class="text-sm leading-relaxed text-muted-foreground">
          A strong body style keeps long-form content readable and balances the visual weight of headings.
        </p>
        <p class="text-sm leading-relaxed text-muted-foreground">
          Thoughtful spacing and cadence help paragraphs scan quickly without feeling dense.
        </p>
      </div>
      <div t0CardFooter>
        <ng-container t0Dialog>
          <button t0DialogTrigger variant="outline" class="w-full">Share Feedback</button>
          <div t0DialogBackdrop></div>
          <div t0DialogContent>
            <ng-container *t0PopupLazy>
              <div t0DialogHeader>
                <h2 t0DialogTitle>Share Feedback</h2>
                <p t0DialogDescription>Let us know how we can improve your experience.</p>
              </div>
              <div t0FieldGroup>
                <div class="grid grid-cols-2 gap-3">
                  <div t0Field>
                    <label t0FieldLabel for="feedback-name">Name</label>
                    <input t0Input id="feedback-name" placeholder="Your name" />
                  </div>
                  <div t0Field>
                    <label t0FieldLabel for="feedback-email">Email</label>
                    <input t0Input id="feedback-email" type="email" placeholder="you@example.com" />
                  </div>
                </div>
                <div t0Field>
                  <label t0FieldLabel for="feedback-category">Category</label>
                  <ng-container t0Select [items]="categories" defaultValue="general">
                    <button t0SelectTrigger id="feedback-category" class="w-full">
                      <span t0SelectValue></span>
                    </button>
                    <div t0SelectContent>
                      <ng-container *t0PopupLazy>
                        <div t0SelectGroup>
                          @for (category of categories; track category.value) {
                            <div t0SelectItem [value]="category.value">{{ category.label }}</div>
                          }
                        </div>
                      </ng-container>
                    </div>
                  </ng-container>
                </div>
                <div t0Field>
                  <label t0FieldLabel for="feedback-message">Message</label>
                  <textarea
                    t0Textarea
                    id="feedback-message"
                    placeholder="Tell us what's on your mind..."
                    class="min-h-24 resize-none"
                  ></textarea>
                </div>
              </div>
              <div t0DialogFooter>
                <button t0DialogClose variant="outline">Cancel</button>
                <button t0Button data-agent-confirm="Sends the feedback">Submit</button>
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class TypographySpecimen {
  protected readonly context = inject(PREVIEW_CONTEXT);
  protected readonly headingLabel = computed(() => {
    const { font, fontHeading } = this.context();
    return fontHeading && fontHeading !== font ? fontHeading : 'Inherit';
  });
  protected readonly categories = [
    { label: 'General', value: 'general' },
    { label: 'Bug Report', value: 'bug' },
    { label: 'Feature Request', value: 'feature' },
    { label: 'Improvement', value: 'improvement' },
  ];
}
