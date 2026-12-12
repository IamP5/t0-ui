import { Component } from '@angular/core';
import { LoginForm } from './components/login-form';

@Component({
  selector: 't0-login-05',
  imports: [LoginForm],
  host: { class: 'flex min-h-svh flex-col items-center justify-center gap-6 bg-background p-6 md:p-10' },
  template: `
    <div class="w-full max-w-sm">
      <t0-login-form />
    </div>
  `,
})
export class Login05 {}
