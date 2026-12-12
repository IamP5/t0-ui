import { Component } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { LucideGalleryVerticalEnd } from '@lucide/angular';
import { SignupForm } from './components/signup-form';

@Component({
  selector: 't0-signup-03',
  imports: [ButtonPrimitive, LucideGalleryVerticalEnd, SignupForm],
  host: { class: 'flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10' },
  template: `
    <div class="flex w-full max-w-sm flex-col gap-6">
      <a uiButton href="#" class="flex items-center gap-2 self-center font-medium">
        <div class="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <svg lucideGalleryVerticalEnd class="size-4" />
        </div>
        Acme Inc.
      </a>
      <t0-signup-form />
    </div>
  `,
})
export class Signup03 {}
