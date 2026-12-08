import { Component, computed, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

// The card's class for each spacing, by toggle value: a table the class-token check can read.
const SPACING_CLASSES = {
  '4': '[--card-spacing:--spacing(4)]',
  '5': '[--card-spacing:--spacing(5)]',
  '6': '[--card-spacing:--spacing(6)]',
  '8': '[--card-spacing:--spacing(8)]',
} as const;

type Spacing = keyof typeof SPACING_CLASSES;

const spacingOptions: readonly { label: string; value: Spacing }[] = [
  { label: '16px', value: '4' },
  { label: '20px', value: '5' },
  { label: '24px', value: '6' },
  { label: '32px', value: '8' },
];

// "Login" alone would name "Login with Google" too, so the submit button is "Submit login" to an agent (K5).
// Upstream keeps one toggle pressed by ignoring an empty value. `deselectable="false"` does that here.
@Component({
  selector: 'docs-card-spacing-demo',
  imports: [
    Button,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Input,
    Label,
    ToggleGroup,
    ToggleGroupItem,
  ],
  template: `
    <div class="mx-auto grid w-full max-w-sm gap-4">
      <div
        t0ToggleGroup
        aria-label="Card spacing"
        [value]="[spacing()]"
        [deselectable]="false"
        (valueChange)="select($event)"
        variant="outline"
        size="sm"
        class="justify-center"
      >
        @for (option of options; track option.value) {
          <button t0ToggleGroupItem [value]="option.value" [attr.aria-label]="'Spacing ' + option.label">
            {{ option.label }}
          </button>
        }
      </div>
      <div t0Card [class]="cardClass()">
        <div t0CardHeader>
          <div t0CardTitle>Login to your account</div>
          <div t0CardDescription>Enter your email below to login to your account</div>
          <div t0CardAction>
            <button t0Button variant="link">Sign Up</button>
          </div>
        </div>
        <div t0CardContent>
          <form>
            <div class="flex flex-col gap-6">
              <div class="grid gap-2">
                <label t0Label for="email-spacing">Email</label>
                <input t0Input id="email-spacing" type="email" placeholder="m@example.com" required />
              </div>
              <div class="grid gap-2">
                <div class="flex items-center">
                  <label t0Label for="password-spacing">Password</label>
                  <a
                    t0Button
                    variant="link"
                    href="#"
                    class="ml-auto inline-block h-auto border-0 p-0 font-normal text-foreground"
                  >
                    Forgot your password?
                  </a>
                </div>
                <input t0Input id="password-spacing" type="password" required />
              </div>
            </div>
          </form>
        </div>
        <div t0CardFooter class="flex-col gap-2">
          <button t0Button type="submit" class="w-full" aria-label="Submit login">Login</button>
          <button t0Button variant="outline" class="w-full">Login with Google</button>
        </div>
      </div>
    </div>
  `,
})
export class CardSpacingDemo {
  protected readonly options = spacingOptions;
  protected readonly spacing = signal<Spacing>('4');
  protected readonly cardClass = computed(() => SPACING_CLASSES[this.spacing()]);

  protected select(value: readonly string[]): void {
    const next = value[0];
    if (next && next in SPACING_CLASSES) this.spacing.set(next as Spacing);
  }
}
