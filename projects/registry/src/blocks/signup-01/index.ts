import { Component } from '@angular/core';
import { SignupForm } from './components/signup-form';

@Component({
  selector: 't0-signup-01',
  imports: [SignupForm],
  host: { class: 'flex min-h-svh w-full items-center justify-center p-6 md:p-10' },
  template: `
    <div class="w-full max-w-sm">
      <div t0SignupForm></div>
    </div>
  `,
})
export class Signup01 {}
