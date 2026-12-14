import { Component } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { LucideGalleryVerticalEnd } from '@lucide/angular';
import { OnboardingSteps } from './components/onboarding-steps';

// The card has a fixed place from the top and is not centered, so the list of steps does not move when
// another step makes the card taller or shorter.
@Component({
  selector: 't0-onboarding-01',
  imports: [ButtonPrimitive, LucideGalleryVerticalEnd, OnboardingSteps],
  host: { class: 'flex min-h-svh flex-col items-center bg-muted p-6 md:p-10 md:pt-[15svh]' },
  template: `
    <div class="flex w-full max-w-lg flex-col gap-6">
      <a uiButton href="#" class="flex items-center gap-2 self-center font-medium">
        <div class="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <svg lucideGalleryVerticalEnd class="size-4" />
        </div>
        Acme Inc.
      </a>
      <t0-onboarding-steps />
    </div>
  `,
})
export class Onboarding01 {}
