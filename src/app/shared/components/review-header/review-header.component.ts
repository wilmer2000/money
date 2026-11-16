import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export interface ReviewCard {
  label: string;
  value: number;
  danger?: boolean;
}

@Component({
  selector: 'app-review-header',
  templateUrl: './review-header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewHeader {
  cards = input.required<ReviewCard[]>();
  rowsLabel = input('');
  hint = input('');
  saveLabel = input('Guardar');
  saving = input(false);
  saveDisabled = input(false);
  cancel = output<void>();
  save = output<void>();
}
