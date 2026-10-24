import { Pipe, PipeTransform } from '@angular/core';
import { TYPE_OPTIONS } from '../constants/type.constants';

const LABELS = new Map(TYPE_OPTIONS.map((option) => [option.id, option.label]));

@Pipe({ name: 'typeLabel' })
export class TypeLabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) {
      return '';
    }

    return LABELS.get(value) ?? value;
  }
}
