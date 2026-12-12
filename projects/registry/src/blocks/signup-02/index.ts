import { Component } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { LucideGalleryVerticalEnd } from '@lucide/angular';
import { SignupForm } from './components/signup-form';

@Component({
  selector: 't0-signup-02',
  imports: [ButtonPrimitive, LucideGalleryVerticalEnd, SignupForm],
  host: { class: 'grid min-h-svh lg:grid-cols-2' },
  template: `
    <div class="flex flex-col gap-4 p-6 md:p-10">
      <div class="flex justify-center gap-2 md:justify-start">
        <a uiButton href="#" class="flex items-center gap-2 font-medium">
          <div class="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <svg lucideGalleryVerticalEnd class="size-4" />
          </div>
          Acme Inc.
        </a>
      </div>
      <div class="flex flex-1 items-center justify-center">
        <div class="w-full max-w-xs">
          <form t0SignupForm></form>
        </div>
      </div>
    </div>
    <div class="relative hidden bg-muted lg:block">
      <img
        src="/placeholder.svg"
        alt="Image"
        class="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
      />
    </div>
  `,
})
export class Signup02 {}
