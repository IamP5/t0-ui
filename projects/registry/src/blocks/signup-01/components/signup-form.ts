import { Component } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

// Upstream's form is a Card, so this element is the card.
@Component({
  selector: 'div[t0SignupForm]',
  imports: [ButtonPrimitive, Button, CardContent, CardDescription, CardHeader, CardTitle, Field, FieldDescription, FieldGroup, FieldLabel, Input],
  hostDirectives: [Card],
  template: `
    <div t0CardHeader>
      <div t0CardTitle>Create an account</div>
      <div t0CardDescription>Enter your information below to create your account</div>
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
            <p t0FieldDescription>We&apos;ll use this to contact you. We will not share your email with anyone else.</p>
          </div>
          <div t0Field>
            <label t0FieldLabel for="password"><span class="sr-only">New </span>Password</label>
            <input t0Input id="password" type="password" required />
            <p t0FieldDescription>Must be at least 8 characters long.</p>
          </div>
          <div t0Field>
            <label t0FieldLabel for="confirm-password">Confirm Password</label>
            <input t0Input id="confirm-password" type="password" required />
            <p t0FieldDescription>Please confirm your password.</p>
          </div>
          <div t0FieldGroup>
            <div t0Field>
              <button t0Button type="submit">Create Account</button>
              <button t0Button variant="outline" type="button">Sign up with Google</button>
              <p t0FieldDescription class="px-6 text-center">Already have an account? <a uiButton href="#">Sign in</a></p>
            </div>
          </div>
        </div>
      </form>
    </div>
  `,
})
export class SignupForm {}
