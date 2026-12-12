import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@/components/ui/button/button';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Spinner } from '@/components/ui/spinner/spinner';
import { SiteIcon, gitHubIcon } from '../../../site/icons';

// Upstream's app/(app)/examples/authentication/components/user-auth-form.tsx.
@Component({
  selector: 'docs-user-auth-form',
  imports: [Button, Field, FieldGroup, FieldLabel, FieldSeparator, Input, SiteIcon, Spinner],
  host: { class: 'grid gap-6' },
  template: `
    <form (submit)="onSubmit($event)">
      <div t0FieldGroup>
        <div t0Field>
          <label t0FieldLabel class="sr-only" for="email">Email</label>
          <input
            t0Input
            id="email"
            placeholder="name@example.com"
            type="email"
            autocapitalize="none"
            autocomplete="email"
            autocorrect="off"
            [disabled]="isLoading()"
          />
        </div>
        <div t0Field>
          <button t0Button type="submit" [disabled]="isLoading()">
            @if (isLoading()) {
              <svg t0Spinner></svg>
            }
            Sign In with Email
          </button>
        </div>
      </div>
    </form>
    <div t0FieldSeparator>Or continue with</div>
    <button t0Button variant="outline" type="button" [disabled]="isLoading()">
      @if (isLoading()) {
        <svg t0Spinner></svg>
      } @else {
        <svg [siteIcon]="gitHub" class="mr-2 h-4 w-4"></svg>
      }
      GitHub
    </button>
  `,
})
export class UserAuthForm {
  protected readonly gitHub = gitHubIcon;
  protected readonly isLoading = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.isLoading.set(true);
    this.timer = setTimeout(() => this.isLoading.set(false), 3000);
  }
}

// Upstream's app/(app)/examples/authentication/page.tsx.
@Component({
  selector: 'docs-authentication-example',
  imports: [Button, FieldDescription, RouterLink, UserAuthForm],
  host: { class: 'contents' },
  template: `
    <div class="md:hidden">
      <img src="/images/examples/authentication-light.png" width="1280" height="843" alt="Authentication" class="block h-auto w-full dark:hidden" />
      <img src="/images/examples/authentication-dark.png" width="1280" height="843" alt="Authentication" class="hidden h-auto w-full dark:block" />
    </div>
    <div class="relative container hidden flex-1 shrink-0 items-center justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0">
      <a t0Button routerLink="/examples/authentication" variant="ghost" class="absolute top-4 right-4 md:top-8 md:right-8">Login</a>
      <div class="relative hidden h-full flex-col p-10 text-primary lg:flex dark:border-r">
        <div class="absolute inset-0 bg-primary/5"></div>
        <div class="relative z-20 flex items-center text-lg font-medium">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="mr-2 h-6 w-6"
            aria-hidden="true"
          >
            <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />
          </svg>
          Acme Inc
        </div>
        <div class="relative z-20 mt-auto">
          <blockquote class="leading-normal text-balance">
            &ldquo;This library has saved me countless hours of work and helped me deliver stunning designs to my clients faster than
            ever before.&rdquo; - Sofia Davis
          </blockquote>
        </div>
      </div>
      <div class="flex items-center justify-center lg:h-[1000px] lg:p-8">
        <div class="mx-auto flex w-full flex-col justify-center gap-6 sm:w-[350px]">
          <div class="flex flex-col gap-2 text-center">
            <h1 class="text-2xl font-semibold tracking-tight">Create an account</h1>
            <p class="text-sm text-muted-foreground">Enter your email below to create your account</p>
          </div>
          <docs-user-auth-form />
          <p t0FieldDescription class="px-6 text-center">
            By clicking continue, you agree to our <a routerLink="/terms">Terms of Service</a> and
            <a routerLink="/privacy">Privacy Policy</a>.
          </p>
        </div>
      </div>
    </div>
  `,
})
export class AuthenticationExample {}
