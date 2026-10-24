import { Pipe, PipeTransform } from '@angular/core';
import { CATEGORY_OPTIONS } from '../constants/category.constants';

const LABELS = new Map(CATEGORY_OPTIONS.map((option) => [option.id, option.label]));

@Pipe({ name: 'categoryLabel' })
export class CategoryLabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) {
      return '';
    }

    return LABELS.get(value) ?? value;
  }
}
