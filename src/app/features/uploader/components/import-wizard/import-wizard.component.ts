import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { UploaderItem } from '../uploader-item/uploader-item.component';

export type ImportStep = 'transactions' | 'credit-card' | 'payments';

@Component({
  selector: 'app-import-wizard',
  templateUrl: './import-wizard.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  imports: [UploaderItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportWizard {
  selected = output<{ file: File; step: ImportStep }>();

  onFile(event: Event, step: ImportStep): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    input.value = '';
    this.selected.emit({ file, step });
  }
}
