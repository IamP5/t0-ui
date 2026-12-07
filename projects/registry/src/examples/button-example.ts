import { Component } from '@angular/core';
import { LucideArrowRight, LucideCircleArrowLeft } from '@lucide/angular';
import { Example, ExampleWrapper } from '@/components/example';
import { Button } from '@/components/ui/button/button';

// shadcn repeats the six visible texts in every row, and an agent finds a control by a name that
// holds a word no other name has. So each `aria-label` adds the row's size and the frame's kind.
@Component({
  selector: 't0-button-example',
  imports: [Example, ExampleWrapper, Button, LucideArrowRight, LucideCircleArrowLeft],
  template: `
    <div t0ExampleWrapper contentClass="lg:grid-cols-1 2xl:grid-cols-1">
      <div t0Example title="Variants &amp; Sizes">
        @for (size of sizes; track size.size) {
          <div class="flex flex-wrap items-center gap-2">
            @for (variant of variants; track variant.variant) {
              <button
                t0Button
                [size]="size.size"
                [variant]="variant.variant"
                [attr.aria-label]="variant.title + ', ' + size.name + ', text only'"
              >
                {{ variant.title }}
              </button>
            }
          </div>
        }
      </div>
      <div t0Example title="Icon Right">
        @for (size of sizes; track size.size) {
          <div class="flex flex-wrap items-center gap-2">
            @for (variant of variants; track variant.variant) {
              <button
                t0Button
                [size]="size.size"
                [variant]="variant.variant"
                [attr.aria-label]="variant.title + ', ' + size.name + ', icon right'"
              >
                {{ variant.title }}
                <!-- shadcn leaves data-icon off this one icon, so the button keeps its full padding. -->
                <svg
                  lucideArrowRight
                  [attr.data-icon]="size.size === 'sm' && variant.variant === 'outline' ? null : 'inline-end'"
                />
              </button>
            }
          </div>
        }
      </div>
      <div t0Example title="Icon Left">
        @for (size of sizes; track size.size) {
          <div class="flex flex-wrap items-center gap-2">
            @for (variant of variants; track variant.variant) {
              <button
                t0Button
                [size]="size.size"
                [variant]="variant.variant"
                [attr.aria-label]="variant.title + ', ' + size.name + ', icon left'"
              >
                <svg lucideCircleArrowLeft data-icon="inline-start" />
                {{ variant.title }}
              </button>
            }
          </div>
        }
      </div>
      <div t0Example title="Icon Only">
        @for (size of sizes; track size.size) {
          <div class="flex flex-wrap items-center gap-2">
            @for (variant of variants; track variant.variant) {
              <button
                t0Button
                [size]="size.icon"
                [variant]="variant.variant"
                [attr.aria-label]="variant.title + ', ' + size.name + ', icon only'"
              >
                <svg lucideArrowRight />
              </button>
            }
          </div>
        }
      </div>
      <div t0Example title="Invalid States">
        @for (size of sizes; track size.size) {
          <div class="flex flex-wrap items-center gap-2">
            @for (variant of variants; track variant.variant) {
              <button
                t0Button
                [size]="size.size"
                [variant]="variant.variant"
                aria-invalid="true"
                [attr.aria-label]="variant.title + ', ' + size.name + ', invalid'"
              >
                {{ variant.title }}
              </button>
            }
          </div>
        }
      </div>
      <div t0Example title="Examples">
        <div class="flex flex-wrap items-center gap-4">
          <div class="flex items-center gap-2">
            <button t0Button variant="outline">Cancel</button>
            <button t0Button>Submit <svg lucideArrowRight data-icon="inline-end" /></button>
          </div>
          <div class="flex items-center gap-2">
            <button t0Button variant="destructive" data-agent-confirm="Presses Delete in the button example. It deletes nothing.">
              Delete
            </button>
            <button t0Button size="icon" aria-label="Next">
              <svg lucideArrowRight data-icon="inline-end" />
            </button>
          </div>
          <a t0Button href="#" aria-label="Link, anchor">Link</a>
        </div>
      </div>
    </div>
  `,
})
export class ButtonExample {
  protected readonly variants = [
    { variant: 'default', title: 'Default' },
    { variant: 'secondary', title: 'Secondary' },
    { variant: 'outline', title: 'Outline' },
    { variant: 'ghost', title: 'Ghost' },
    { variant: 'destructive', title: 'Destructive' },
    { variant: 'link', title: 'Link' },
  ] as const;

  protected readonly sizes = [
    { size: 'xs', icon: 'icon-xs', name: 'xs' },
    { size: 'sm', icon: 'icon-sm', name: 'sm' },
    { size: 'default', icon: 'icon', name: 'md' },
    { size: 'lg', icon: 'icon-lg', name: 'lg' },
  ] as const;
}
