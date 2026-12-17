import { Component } from '@angular/core';
import {
  LucideCar,
  LucideCoffee,
  LucideDynamicIcon,
  LucideEllipsis,
  LucideShoppingCart,
  LucideTv,
  LucideWallet,
} from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import {
  Menu,
  MenuContent,
  MenuHighlight,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { Table, TableBody, TableCell, TableContainer, TableRow } from '@/components/ui/table/table';
import { PopupLazy } from '@/lib/popup';

const TRANSACTIONS = [
  { name: 'Blue Bottle Coffee', category: 'Food & Drink', date: 'Today, 10:24 AM', amount: '-$6.50', icon: LucideCoffee },
  { name: 'Whole Foods Market', category: 'Groceries', date: 'Yesterday', amount: '-$142.30', icon: LucideShoppingCart },
  { name: 'Stripe Payout', category: 'Income', date: 'Oct 12', amount: '+$4,200.00', icon: LucideWallet },
  { name: 'Uber Technologies', category: 'Transport', date: 'Oct 11', amount: '-$24.10', icon: LucideCar },
  { name: 'Netflix Subscription', category: 'Entertainment', date: 'Oct 10', amount: '-$19.99', icon: LucideTv },
];

@Component({
  selector: 't0-recent-transactions',
  imports: [
    Button,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    LucideDynamicIcon,
    LucideEllipsis,
    Menu,
    MenuContent,
    MenuHighlight,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableRow,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Recent Transactions</div>
        <div t0CardDescription>Your latest account activity.</div>
        <div t0CardAction>
          <button t0Button variant="outline" size="sm">View All</button>
        </div>
      </div>
      <div t0CardContent>
        <div t0TableContainer>
          <table t0Table aria-label="Recent Transactions">
            <tbody t0TableBody>
              @for (row of rows; track row.name) {
                <tr t0TableRow>
                  <td t0TableCell class="w-10">
                    <div class="flex size-10 items-center justify-center rounded-lg bg-muted">
                      <svg [lucideIcon]="row.icon" class="size-4 shrink-0" />
                    </div>
                  </td>
                  <td t0TableCell>
                    <div class="flex flex-col">
                      <span class="font-medium">{{ row.name }}</span>
                      <span class="text-sm text-muted-foreground">{{ row.category }}</span>
                    </div>
                  </td>
                  <td t0TableCell class="text-sm text-muted-foreground">{{ row.date }}</td>
                  <td t0TableCell class="text-right">
                    <span
                      class="text-sm font-semibold tabular-nums"
                      [class.text-emerald-500]="row.amount.startsWith('+')"
                    >{{ row.amount }}</span>
                  </td>
                  <td t0TableCell class="w-8">
                    <ng-container t0Menu presentation="auto">
                      <button
                        t0MenuTrigger
                        variant="ghost"
                        size="icon-sm"
                        [attr.aria-label]="'Actions for ' + row.name"
                      >
                        <svg lucideEllipsis />
                      </button>
                      <div t0MenuContent align="end">
                        <ng-container *t0PopupLazy>
                          <span t0MenuHighlight></span>
                          <div t0MenuItem value="view-details">View details</div>
                          <div t0MenuItem value="add-note">Add note</div>
                          <div t0MenuItem value="categorize">Categorize</div>
                          <div t0MenuSeparator></div>
                          <div
                            t0MenuItem
                            value="dispute"
                            [attr.data-agent-confirm]="'Disputes the ' + row.amount + ' transaction with ' + row.name"
                          >
                            Dispute
                          </div>
                        </ng-container>
                      </div>
                    </ng-container>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class RecentTransactions {
  protected readonly rows = TRANSACTIONS;
}
