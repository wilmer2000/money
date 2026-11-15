import { ChangeDetectionStrategy, Component, input, linkedSignal, output } from '@angular/core';
import { Option } from '../../../../shared/constants/option.interface';

export interface SearchValue {
  id: string;
  text: string;
}

@Component({
  selector: 'app-search-select',
  templateUrl: './search-select.component.html',
  styles: `
    :host {
      display: block;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchSelect {
  id = input.required<string>();
  label = input('');
  placeholder = input('');
  options = input<Option[]>([]);

  selected = linkedSignal(() => this.options()[0]?.id ?? '');
  readonly searchChange = output<SearchValue>();

  setOption(event: Event): void {
    this.selected.set((event.target as HTMLSelectElement).value);
  }

  search(event: Event): void {
    this.searchChange.emit({
      id: this.selected(),
      text: (event.target as HTMLInputElement).value,
    });
  }
}
