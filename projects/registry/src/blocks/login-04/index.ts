import { Component } from '@angular/core';
import { LoginForm } from './components/login-form';

@Component({
  selector: 't0-login-04',
  imports: [LoginForm],
  host: { class: 'flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10' },
  template: `
    <div class="w-full max-w-sm md:max-w-4xl">
      <t0-login-form />
    </div>
  `,
})
export class Login04 {}
