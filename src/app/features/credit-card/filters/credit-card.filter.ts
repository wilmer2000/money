import { computed } from '@angular/core';
import { Filter } from '../../../core/components/filters/filters.component';

export const CREDIT_CARD_FILTERS = computed<Filter[]>(() => [
  {
    id: 'type',
    title: 'Tipos',
    options: [
      { id: 'all', label: 'Todas' },
      { id: 'none', label: 'Vacío' },
    ],
    type: 'single',
  },
  {
    id: 'category',
    title: 'Categoria',
    options: [
      { id: 'all', label: 'Todas' },
      { id: 'none', label: 'Vacío' },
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
]);
