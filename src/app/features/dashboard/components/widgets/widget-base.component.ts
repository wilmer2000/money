// Shared formatting for the dashboard widgets.
export abstract class WidgetBase {
  abstract readonly title: string;
  abstract readonly description: string;

  // Uruguay-style grouping: $1.234.567
  protected uyu(value: number): string {
    return '$' + new Intl.NumberFormat('es-UY', { maximumFractionDigits: 0 }).format(value);
  }
}
