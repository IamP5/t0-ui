import { Component } from '@angular/core';
import { LoginForm } from './components/login-form';

@Component({
  selector: 't0-login-01',
  imports: [LoginForm],
  host: { class: 'flex min-h-svh w-full items-center justify-center p-6 md:p-10' },
  template: `
    <div class="w-full max-w-sm">
      <t0-login-form />
    </div>
  `,
})
export class Login01 {}
