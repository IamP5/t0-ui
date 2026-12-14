import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { LoginForm } from '@/blocks/login-01/components/login-form';
import { SignupForm } from '@/blocks/signup-04/components/signup-form';

@Component({
  selector: 'app-root',
  imports: [LoginForm, SignupForm],
  template: `
    <div id="login" class="w-96 p-6"><t0-login-form /></div>
    <div id="signup" class="w-200 p-6"><t0-signup-form /></div>
  `,
})
export class App {
  /** What each request sent. */
  readonly sent: Record<string, unknown>[] = [];
  #answer: (refusal?: string) => void = () => {};

  constructor() {
    for (const form of [LoginForm, SignupForm]) {
      Object.assign(form.prototype, {
        request: (values: FormData) => {
          this.sent.push(Object.fromEntries(values));
          return new Promise<string | void>((resolve) => (this.#answer = resolve));
        },
      });
    }
    Object.assign(globalThis, { app: this });
  }

  answer(refusal?: string): void {
    this.#answer(refusal);
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
