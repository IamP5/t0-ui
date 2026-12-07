import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';

@Component({
  selector: 'docs-card-demo',
  imports: [
    Button,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Input,
    Label,
  ],
  template: `
    <div t0Card class="w-full max-w-sm">
      <div t0CardHeader>
        <div t0CardTitle>Login to your account</div>
        <div t0CardDescription>Enter your email below to login to your account</div>
        <div t0CardAction>
          <button t0Button variant="link">Sign Up</button>
        </div>
      </div>
      <div t0CardContent>
        <form>
          <div class="flex flex-col gap-6">
            <div class="grid gap-2">
              <label t0Label for="email">Email</label>
              <input t0Input id="email" type="email" placeholder="m@example.com" required />
            </div>
            <div class="grid gap-2">
              <div class="flex items-center">
                <label t0Label for="password">Password</label>
                <a
                  t0Button
                  variant="link"
                  href="#"
                  class="ml-auto inline-block h-auto border-0 p-0 font-normal text-foreground"
                >
                  Forgot your password?
                </a>
              </div>
              <input t0Input id="password" type="password" required />
            </div>
          </div>
        </form>
      </div>
      <div t0CardFooter class="flex-col gap-2">
        <button t0Button type="submit" class="w-full">Log in</button>
        <button t0Button variant="outline" class="w-full">Login with Google</button>
      </div>
    </div>
  `,
})
export class CardDemo {}
