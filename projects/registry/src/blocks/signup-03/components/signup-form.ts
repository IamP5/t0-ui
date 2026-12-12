import { Component } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 't0-signup-form',
  imports: [ButtonPrimitive, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, FieldDescription, FieldGroup, FieldLabel, Input],
  host: { class: 'flex flex-col gap-6' },
  template: `
    <div t0Card>
      <div t0CardHeader class="text-center">
        <div t0CardTitle class="text-xl">Create your account</div>
        <div t0CardDescription>Enter your email below to create your account</div>
      </div>
      <div t0CardContent>
        <form>
          <div t0FieldGroup>
            <div t0Field>
              <label t0FieldLabel for="name">Full Name</label>
              <input t0Input id="name" type="text" placeholder="John Doe" required />
            </div>
            <div t0Field>
              <label t0FieldLabel for="email">Email</label>
              <input t0Input id="email" type="email" placeholder="m@example.com" required />
            </div>
            <div t0Field>
              <div t0Field class="grid grid-cols-2 gap-4">
                <div t0Field>
                  <label t0FieldLabel for="password"><span class="sr-only">New </span>Password</label>
                  <input t0Input id="password" type="password" required />
                </div>
                <div t0Field>
                  <label t0FieldLabel for="confirm-password">Confirm Password</label>
                  <input t0Input id="confirm-password" type="password" required />
                </div>
              </div>
              <p t0FieldDescription>Must be at least 8 characters long.</p>
            </div>
            <div t0Field>
              <button t0Button type="submit">Create Account</button>
              <p t0FieldDescription class="text-center">Already have an account? <a uiButton href="#">Sign in</a></p>
            </div>
          </div>
        </form>
      </div>
    </div>
    <p t0FieldDescription class="px-6 text-center">
      By clicking continue, you agree to our <a uiButton href="#">Terms of Service</a>
      and <a uiButton href="#">Privacy Policy</a>.
    </p>
  `,
})
export class SignupForm {}
