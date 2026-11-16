import { computed, inject, Signal } from '@angular/core';
import type { Filter } from '../../../core/components/filters/filters.component';
import { TYPE_OPTIONS } from '../../../shared/constants/type.constants';
import { CategoriesService } from '../../categories/services/categories.service';

export const CREDIT_CARD_FILTERS = (): Signal<Filter[]> => {
  const categories = inject(CategoriesService);

  return computed<Filter[]>(() => [
    {
      id: 'type',
      title: 'Tipos',
      options: [{ id: 'all', label: 'Todas' }, { id: 'none', label: 'Vacío' }, ...TYPE_OPTIONS],
      type: 'single',
    },
    {
      id: 'category',
      title: 'Categoria',
      options: [
        { id: 'all', label: 'Todas' },
        { id: 'none', label: 'Vacío' },
        ...categories.options(),
      ],
      type: 'multi',
    },
    { id: 'date', title: '', options: [], type: 'date-range' },
    {
      id: 'search-column',
      options: [
        { id: 'cardNumber', label: 'Tarjeta' },
        { id: 'authorizationNumber', label: 'Autorización' },
        { id: 'description', label: 'Descripción' },
        { id: 'category', label: 'Categoría' },
        { id: 'type', label: 'Tipo' },
      ],
      type: 'search-selection',
    },
    { id: 'search-text', options: [], type: 'search' },
    { id: 'duplicates', title: 'Solo duplicados', options: [], type: 'toggle' },
  ]);
};
