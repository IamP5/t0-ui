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
import { injectTranslation, type Translations } from '../../docs/preview/language';

// A type, not an interface: `Translations` needs a string record, and an interface is not one.
type Values = {
  title: string;
  description: string;
  signUp: string;
  email: string;
  emailPlaceholder: string;
  password: string;
  forgotPassword: string;
  login: string;
  submit: string;
  loginWithGoogle: string;
};

const translations: Translations<Values> = {
  en: {
    dir: 'ltr',
    values: {
      title: 'Login to your account',
      description: 'Enter your email below to login to your account',
      signUp: 'Sign Up',
      email: 'Email',
      emailPlaceholder: 'm@example.com',
      password: 'Password',
      forgotPassword: 'Forgot your password?',
      login: 'Login',
      submit: 'Submit login',
      loginWithGoogle: 'Login with Google',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      title: 'تسجيل الدخول إلى حسابك',
      description: 'أدخل بريدك الإلكتروني أدناه لتسجيل الدخول إلى حسابك',
      signUp: 'إنشاء حساب',
      email: 'البريد الإلكتروني',
      emailPlaceholder: 'm@example.com',
      password: 'كلمة المرور',
      forgotPassword: 'نسيت كلمة المرور؟',
      login: 'تسجيل الدخول',
      submit: 'إرسال تسجيل الدخول',
      loginWithGoogle: 'تسجيل الدخول باستخدام Google',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      title: 'התחבר לחשבון שלך',
      description: 'הזן את האימייל שלך למטה כדי להתחבר לחשבון שלך',
      signUp: 'הירשם',
      email: 'אימייל',
      emailPlaceholder: 'm@example.com',
      password: 'סיסמה',
      forgotPassword: 'שכחת את הסיסמה?',
      login: 'התחבר',
      submit: 'שלח התחברות',
      loginWithGoogle: 'התחבר עם Google',
    },
  },
};

// The login name alone would name the Google button too, so the submit button has its own (K5).
@Component({
  selector: 'docs-card-rtl-demo',
  imports: [Button, Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Input, Label],
  template: `
    <div t0Card class="w-full max-w-sm" [attr.dir]="dir()">
      <div t0CardHeader>
        <div t0CardTitle>{{ t().title }}</div>
        <div t0CardDescription>{{ t().description }}</div>
        <div t0CardAction>
          <button t0Button variant="link">{{ t().signUp }}</button>
        </div>
      </div>
      <div t0CardContent>
        <form>
          <div class="flex flex-col gap-6">
            <div class="grid gap-2">
              <label t0Label for="email-rtl">{{ t().email }}</label>
              <input t0Input id="email-rtl" type="email" [placeholder]="t().emailPlaceholder" required />
            </div>
            <div class="grid gap-2">
              <div class="flex items-center">
                <label t0Label for="password-rtl">{{ t().password }}</label>
                <a
                  t0Button
                  variant="link"
                  href="#"
                  class="ms-auto inline-block h-auto border-0 p-0 font-normal text-foreground"
                >
                  {{ t().forgotPassword }}
                </a>
              </div>
              <input t0Input id="password-rtl" type="password" required />
            </div>
          </div>
        </form>
      </div>
      <div t0CardFooter class="flex-col gap-2">
        <button t0Button type="submit" class="w-full" [attr.aria-label]="t().submit">{{ t().login }}</button>
        <button t0Button variant="outline" class="w-full">{{ t().loginWithGoogle }}</button>
      </div>
    </div>
  `,
})
export class CardRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}
