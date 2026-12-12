import { Component } from '@angular/core';
import { SignupForm } from './components/signup-form';

@Component({
  selector: 't0-signup-04',
  imports: [SignupForm],
  host: { class: 'flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10' },
  template: `
    <div class="w-full max-w-sm md:max-w-4xl">
      <t0-signup-form />
    </div>
  `,
})
export class Signup04 {}
