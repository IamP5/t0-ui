import { Component, computed, signal } from '@angular/core';
import { LucideCheck, LucideMinus } from '@lucide/angular';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { NativeSelect, NativeSelectOption, NativeSelectWrapper } from '@/components/ui/native-select/native-select';
import { Switch } from '@/components/ui/switch/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { AutoSize } from '@/lib/auto-size';
import { Flip, FlipItem } from '@/lib/flip';
import { Presence, presenceList } from '@/lib/presence';
import { injectIsMobile } from '@/lib/use-mobile';
import { PRODUCT, RIVALS, SECTIONS, type Feature } from './data';

interface Row {
  readonly id: string;
  /** None in the row that names the section. */
  readonly feature?: Feature;
}

@Component({
  selector: 't0-comparison-01',
  imports: [
    AutoSize,
    Badge,
    Button,
    Field,
    FieldLabel,
    Flip,
    FlipItem,
    LucideCheck,
    LucideMinus,
    NativeSelect,
    NativeSelectOption,
    NativeSelectWrapper,
    Presence,
    Switch,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
  ],
  host: { class: 'block w-full px-6 py-16 md:py-24' },
  template: `
    <section aria-labelledby="comparison-title" class="mx-auto flex w-full max-w-5xl flex-col gap-10">
      <div class="flex max-w-xl flex-col gap-3">
        <h2 id="comparison-title" class="font-heading text-3xl font-semibold tracking-tight text-balance md:text-4xl">How Acme compares</h2>
        <p class="text-base text-pretty text-muted-foreground">
          What you get for your money, next to the tools teams move from. Prices are per month.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-x-6 gap-y-4">
        <div t0Field orientation="horizontal" class="w-auto">
          <button t0Switch [(checked)]="onlyDifferences"></button>
          <label t0FieldLabel>Only show differences</label>
        </div>
        <div t0Field orientation="horizontal" class="w-auto md:hidden">
          <label t0FieldLabel>Compare with</label>
          <div t0NativeSelectWrapper>
            <select t0NativeSelect [value]="rival()" (valueChange)="rival.set($event)">
              @for (column of rivals; track column.id) {
                <option t0NativeSelectOption [value]="column.id">{{ column.name }}</option>
              }
            </select>
          </div>
        </div>
        <p class="sr-only" aria-live="polite">{{ shown() }} of {{ total }} features shown</p>
      </div>

      <!-- The height runs on the spring of the rows, so the last row is never cut off. Clip, and not
           hidden, because a box that scrolls would hold the header in place of the page. Give a page with
           a sticky site header the height of it as --header-height, and the names stop below it. -->
      <div
        t0AutoSize
        class="relative isolate motion-morph flow-root overflow-clip [--motion-duration:var(--motion-duration-spatial)] [--motion-ease:var(--motion-ease-spatial)]"
      >
        <table t0Table t0Flip aria-labelledby="comparison-title" class="table-fixed border-separate border-spacing-0">
          <thead t0TableHeader>
            <tr t0TableRow>
              <th t0TableHead class="sticky top-(--header-height,0px) z-10 h-auto w-2/5 border-b bg-background md:w-1/3">
                <span class="sr-only">Feature</span>
              </th>
              @for (column of columns; track column.id) {
                <th
                  t0TableHead
                  scope="col"
                  class="sticky top-(--header-height,0px) z-10 h-auto border-b py-4 text-center align-bottom wrap-break-word whitespace-normal text-foreground"
                  [class.bg-muted]="column === product"
                  [class.bg-background]="column !== product"
                  [class.max-md:hidden]="column !== product && column.id !== rival()"
                >
                  {{ column.name }}
                  <span class="block text-xs font-normal tracking-normal normal-case" [class.text-muted-foreground]="column !== product">
                    {{ column.price }}
                  </span>
                </th>
              }
            </tr>
          </thead>
          @for (section of sections; track section.id) {
            <tbody t0TableBody>
              @for (row of section.rows(); track row.item.id) {
                <!-- A row that comes back waits until the others have made room, so no text runs over another. -->
                <tr
                  t0TableRow
                  class="*:border-b transition-[background-color,opacity] [transition-delay:0s,calc(var(--motion-duration-effects)*var(--motion-speed)*var(--motion-movement))] data-ending-style:opacity-0 data-ending-style:[transition-delay:0s] data-starting-style:opacity-0"
                  [t0FlipItem]="row.item.id"
                  [t0Presence]="row.present"
                  [presenceEnter]="row.added"
                  (exited)="row.done()"
                >
                  @if (row.item.feature; as feature) {
                    <th t0TableHead scope="row" class="h-auto py-3 text-[length:inherit] tracking-normal whitespace-normal normal-case text-foreground">
                      <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
                        {{ feature.name }}
                        @if (feature.isNew) {
                          <span t0Badge variant="secondary">New</span>
                        }
                      </span>
                      @if (feature.hint) {
                        <span class="block text-xs font-normal text-muted-foreground">{{ feature.hint }}</span>
                      }
                    </th>
                    @for (column of columns; track column.id) {
                      <td
                        t0TableCell
                        class="text-center wrap-break-word whitespace-normal"
                        [class.max-md:hidden]="column !== product && column.id !== rival()"
                      >
                        @let value = feature.values[column.id];
                        @if (value === true) {
                          <svg lucideCheck class="inline size-4" /><span class="sr-only">Included</span>
                        } @else if (value) {
                          {{ value }}
                        } @else {
                          <svg lucideMinus class="inline size-4 text-muted-foreground" /><span class="sr-only">Not included</span>
                        }
                      </td>
                    }
                  } @else {
                    <th t0TableHead scope="rowgroup" class="h-auto pt-8 pb-2 whitespace-normal text-muted-foreground">{{ section.title }}</th>
                    @for (column of columns; track column.id) {
                      <td t0TableCell [class.max-md:hidden]="column !== product && column.id !== rival()"></td>
                    }
                  }
                </tr>
              }
            </tbody>
          }
        </table>
        <!-- The columns once more, behind the rows. A tint on the cells would come apart as the rows glide. -->
        <div aria-hidden="true" class="absolute inset-0 -z-10 flex">
          <div class="w-2/5 md:w-1/3"></div>
          @for (column of columns; track column.id) {
            <div
              class="flex-1"
              [class.bg-muted]="column === product"
              [class.max-md:hidden]="column !== product && column.id !== rival()"
            ></div>
          }
        </div>
      </div>

      <div class="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-sm text-muted-foreground">Try every feature for 14 days. No card needed.</p>
        <a t0Button href="#">Start free trial</a>
      </div>
    </section>
  `,
})
export class Comparison01 {
  protected readonly product = PRODUCT;
  protected readonly rivals = RIVALS;
  protected readonly columns = [PRODUCT, ...RIVALS];

  protected readonly onlyDifferences = signal(false);
  /** The one other column a phone has room for. */
  protected readonly rival = signal(RIVALS[0]!.id);

  // The class `max-md:hidden` picks the columns, so a phone is right before any script runs. Which
  // features differ depends on the columns in sight, and that is asked only after a press.
  private readonly isMobile = injectIsMobile();
  private readonly compared = computed(() => [PRODUCT.id, ...(this.isMobile() ? [this.rival()] : RIVALS.map(({ id }) => id))]);

  protected readonly sections = SECTIONS.map(({ id, title, features }) => ({
    id,
    title,
    rows: presenceList(
      computed<readonly Row[]>(() => {
        const rows = features.filter((feature) => this.shows(feature)).map((feature) => ({ id: feature.id, feature }));
        return rows.length ? [{ id: `${id}-title` }, ...rows] : [];
      }),
      (row) => row.id,
    ),
  }));

  private readonly features = SECTIONS.flatMap((section) => section.features);
  protected readonly total = this.features.length;
  protected readonly shown = computed(() => this.features.filter((feature) => this.shows(feature)).length);

  private shows({ values }: Feature): boolean {
    return !this.onlyDifferences() || new Set(this.compared().map((id) => values[id])).size > 1;
  }
}
