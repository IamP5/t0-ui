import { Component, signal } from '@angular/core';
import { LucideChevronsUpDown } from '@lucide/angular';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  orderNumber: string;
  status: string;
  shipped: string;
  shippingAddress: string;
  address: string;
  items: string;
  itemsDescription: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      orderNumber: 'Order #4189',
      status: 'Status',
      shipped: 'Shipped',
      shippingAddress: 'Shipping address',
      address: '100 Market St, San Francisco',
      items: 'Items',
      itemsDescription: '2x Studio Headphones',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      orderNumber: 'الطلب #4189',
      status: 'الحالة',
      shipped: 'تم الشحن',
      shippingAddress: 'عنوان الشحن',
      address: '100 Market St, San Francisco',
      items: 'العناصر',
      itemsDescription: '2x سماعات الاستوديو',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      orderNumber: 'הזמנה #4189',
      status: 'סטטוס',
      shipped: 'נשלח',
      shippingAddress: 'כתובת משלוח',
      address: '100 Market St, San Francisco',
      items: 'פריטים',
      itemsDescription: '2x אוזניות סטודיו',
    },
  },
};

@Component({
  selector: 'docs-collapsible-rtl-demo',
  imports: [Collapsible, CollapsiblePanel, CollapsibleTrigger, LucideChevronsUpDown],
  template: `
    <div t0Collapsible [(open)]="open" class="flex w-[350px] flex-col gap-2" [attr.dir]="dir()">
      <div class="flex items-center justify-between gap-4 px-4">
        <h4 class="text-sm font-semibold">{{ t().orderNumber }}</h4>
        <button t0CollapsibleTrigger variant="ghost" size="icon" class="size-8">
          <svg lucideChevronsUpDown />
          <span class="sr-only">Toggle details</span>
        </button>
      </div>
      <div class="flex items-center justify-between rounded-md border px-4 py-2 text-sm">
        <span class="text-muted-foreground">{{ t().status }}</span>
        <span class="font-medium">{{ t().shipped }}</span>
      </div>
      <div t0CollapsiblePanel class="flex flex-col gap-2">
        <div class="rounded-md border px-4 py-2 text-sm">
          <p class="font-medium">{{ t().shippingAddress }}</p>
          <p class="text-muted-foreground">{{ t().address }}</p>
        </div>
        <div class="rounded-md border px-4 py-2 text-sm">
          <p class="font-medium">{{ t().items }}</p>
          <p class="text-muted-foreground">{{ t().itemsDescription }}</p>
        </div>
      </div>
    </div>
  `,
})
export class CollapsibleRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  protected readonly open = signal(false);
}
