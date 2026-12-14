import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Blog01 } from '@/blocks/blog-01/index';
import { Changelog01 } from '@/blocks/changelog-01/index';
import { Comparison01 } from '@/blocks/comparison-01/index';
import { Contact01 } from '@/blocks/contact-01/index';
import { Cta01 } from '@/blocks/cta-01/index';
import { Faq01 } from '@/blocks/faq-01/index';
import { SiteFooter } from '@/blocks/footer-01/components/site-footer';
import { SiteHeader } from '@/blocks/header-01/components/site-header';
import { Hero01 } from '@/blocks/hero-01/index';
import { LogoCloud01 } from '@/blocks/logo-cloud-01/index';
import { Newsletter01 } from '@/blocks/newsletter-01/index';
import { Pricing01 } from '@/blocks/pricing-01/index';

// Every marketing block on one page, under the header of header-01 and with its height, as the page
// of header-01 gives it.
@Component({
  selector: 'app-root',
  imports: [Blog01, Changelog01, Comparison01, Contact01, Cta01, Faq01, Hero01, LogoCloud01, Newsletter01, Pricing01, SiteFooter, SiteHeader],
  host: { class: 'flex min-h-svh w-full flex-col [--header-height:--spacing(16)]' },
  template: `
    <t0-site-header id="header" class="sticky top-0 z-40" />
    <t0-hero-01 id="hero" />
    <t0-logo-cloud-01 id="logos" />
    <t0-pricing-01 id="pricing" />
    <t0-comparison-01 id="comparison" />
    <t0-faq-01 id="faq" />
    <t0-blog-01 id="blog" />
    <t0-changelog-01 id="changelog" />
    <t0-contact-01 id="contact" />
    <t0-newsletter-01 id="newsletter" />
    <t0-cta-01 id="cta" />
    <t0-site-footer id="footer" />
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
