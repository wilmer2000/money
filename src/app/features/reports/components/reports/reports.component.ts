import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TotalsGraph } from '../graphs/totals-graph/totals-graph.component';
import { MonthlyExpenseGraph } from '../graphs/monthly-expense-graph/monthly-expense-graph.component';
import { ExpensesByCategoryGraph } from '../graphs/expenses-by-category-graph/expenses-by-category-graph.component';
import { CumulativeExpenseGraph } from '../graphs/cumulative-expense-graph/cumulative-expense-graph.component';
import { MonthlyAverageGraph } from '../graphs/monthly-average-graph/monthly-average-graph.component';
import { CategoryVariationGraph } from '../graphs/category-variation-graph/category-variation-graph.component';

@Component({
  selector: 'app-reports',
  templateUrl: './reports.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  imports: [
    TotalsGraph,
    MonthlyExpenseGraph,
    ExpensesByCategoryGraph,
    CumulativeExpenseGraph,
    MonthlyAverageGraph,
    CategoryVariationGraph,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Reports {}
