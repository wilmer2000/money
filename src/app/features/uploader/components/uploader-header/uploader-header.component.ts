import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-uploader-header',
  templateUrl: './uploader-header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UploaderHeader {
  pendingRows = input.required<number>();
  duplicates = input.required<number>();
  possibleErrors = input.required<number>();
  saving = input.required<boolean>();
  staged = input.required<boolean>();
  cancel = output<void>();
  save = output<void>();
}
