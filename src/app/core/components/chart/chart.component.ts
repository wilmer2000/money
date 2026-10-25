import { Chart as ChartJs, ChartConfiguration, ChartDataset } from 'chart.js';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  viewChild,
} from '@angular/core';

interface ChartData {
  label: string;
  color: string;
  value: number;
}

@Component({
  selector: 'app-chart',
  template: `
    <canvas #canvas aria-label="{{ title() }}" class="w-full max-w-128 h-64 sm:h-72"></canvas>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Chart implements AfterViewInit {
  type = input.required<'bar' | 'line' | 'pie' | 'doughnut'>();
  data = input.required<ChartData[]>();
  title = input<string>();
  colors = input<{
    palette: 'auto' | 'default';
  }>();
  legend = input<'show' | 'hide'>();
  axis = input<{
    title: string;
    format?: 'currency' | 'number';
  }>();
  responsive = input<'responsive' | 'fixed'>();
  maintainAspectRatio = input<'keep' | 'stretch'>();

  private readonly canvas = viewChild.required<ElementRef>('canvas');
  private instance: ChartJs | null = null;

  ngAfterViewInit(): void {
    const canvas = this.canvas().nativeElement;

    if (this.instance) {
      this.instance.destroy();
    }

    let labels: string[] = [];
    let values: number[] = [];
    let colors: string[] = [];

    for (const item of this.data()) {
      labels.push(item.label);
      values.push(item.value);
      colors.push(item.color);
    }

    const config: ChartConfiguration = {
      type: this.type(),
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: colors,
          } as ChartDataset,
        ],
      },
      options: {
        responsive: this.responsive() !== 'fixed',
        maintainAspectRatio: this.maintainAspectRatio() !== 'stretch',
        plugins: {
          legend: {
            display: this.legend() !== 'hide',
          },
        },
        scales: {
          y: {
            title: {
              text: this.axis()?.title ?? '',
            },
          },
        },
      },
    };

    this.instance = new ChartJs(canvas, config);
  }
}
