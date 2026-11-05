import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-uploader-item',
  templateUrl: './uploader-item.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UploaderItem {
  icon = input.required<string>();
  caption = input.required<string>();
  download = input.required<string>();
  file = output<Event>();

  select(value: Event) {
    this.file.emit(value);
  }
}
