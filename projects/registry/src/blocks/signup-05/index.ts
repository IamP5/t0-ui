import { Component } from '@angular/core';
import { SignupForm } from './components/signup-form';

@Component({
  selector: 't0-signup-05',
  imports: [SignupForm],
  host: { class: 'flex min-h-svh flex-col items-center justify-center gap-6 bg-background p-6 md:p-10' },
  template: `
    <div class="w-full max-w-sm">
      <t0-signup-form />
    </div>
  `,
})
export class Signup05 {}
