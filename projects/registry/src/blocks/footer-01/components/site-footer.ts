import { Component } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Separator } from '@/components/ui/separator/separator';
import { NewsletterForm } from './newsletter-form';

// This is sample data.
const columns = [
  { title: 'Product', links: ['Shared inbox', 'Automations', 'Reports', 'Pricing'] },
  { title: 'Resources', links: ['Documentation', 'Guides', 'Changelog', 'System status'] },
  { title: 'Company', links: ['About us', 'Customers', 'Careers', 'Contact'] },
];

@Component({
  selector: 't0-site-footer',
  imports: [ButtonPrimitive, NewsletterForm, Separator],
  host: { class: 'block' },
  template: `
    <footer class="border-t">
      <div class="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12">
        <div class="grid gap-10 lg:grid-cols-5 lg:gap-16">
          <div class="flex max-w-sm flex-col gap-6 lg:col-span-2">
            <div class="flex flex-col items-start gap-2">
              <a uiButton href="#" class="font-heading text-lg font-semibold">Acme Inc</a>
              <p class="text-sm text-pretty text-muted-foreground">One inbox for every customer question.</p>
            </div>
            <t0-newsletter-form />
          </div>
          <nav aria-label="Footer" class="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-3">
            @for (column of columns; track column.title) {
              <div class="flex flex-col gap-3">
                <h2 [id]="'footer-01-' + column.title" class="text-sm font-medium">{{ column.title }}</h2>
                <ul [attr.aria-labelledby]="'footer-01-' + column.title" class="flex flex-col items-start gap-2">
                  @for (link of column.links; track link) {
                    <li><a uiButton href="#" [class]="linkClass">{{ link }}</a></li>
                  }
                </ul>
              </div>
            }
          </nav>
        </div>
        <div t0Separator></div>
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-sm text-muted-foreground">© {{ year }} Acme Inc</p>
          <ul aria-label="Legal" class="flex flex-wrap gap-x-6 gap-y-2">
            @for (link of legal; track link) {
              <li><a uiButton href="#" [class]="linkClass">{{ link }}</a></li>
            }
          </ul>
        </div>
      </div>
    </footer>
  `,
})
export class SiteFooter {
  protected readonly columns = columns;
  protected readonly legal = ['Privacy', 'Terms', 'Cookies'];
  protected readonly year = new Date().getFullYear();
  protected readonly linkClass = 'text-sm text-muted-foreground motion-effects hover:text-foreground';
}
