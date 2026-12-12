import { Component } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 't0-login-form',
  imports: [ButtonPrimitive, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, FieldDescription, FieldGroup, FieldLabel, Input],
  host: { class: 'flex flex-col gap-6' },
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Login to your account</div>
        <div t0CardDescription>Enter your email below to login to your account</div>
      </div>
      <div t0CardContent>
        <form>
          <div t0FieldGroup>
            <div t0Field>
              <label t0FieldLabel for="email">Email</label>
              <input t0Input id="email" type="email" placeholder="m@example.com" required />
            </div>
            <div t0Field>
              <div class="flex items-center">
                <label t0FieldLabel for="password">Password</label>
                <a uiButton href="#" class="ml-auto inline-block text-sm underline-offset-4 hover:underline">Forgot your password?</a>
              </div>
              <input t0Input id="password" type="password" required />
            </div>
            <div t0Field>
              <button t0Button type="submit" aria-label="Login with email">Login</button>
              <button t0Button variant="outline" type="button">Login with Google</button>
              <p t0FieldDescription class="text-center">Don&apos;t have an account? <a uiButton href="#">Sign up</a></p>
            </div>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class LoginForm {}
