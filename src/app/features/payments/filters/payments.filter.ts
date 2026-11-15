import { computed, inject, Signal } from '@angular/core';
import type { Filter } from '../../../core/components/filters/filters.component';
import { CategoriesService } from '../../categories/services/categories.service';

export const paymentFilters = (): Signal<Filter[]> => {
  const categories = inject(CategoriesService);

  return computed<Filter[]>(() => [
    {
      id: 'status',
      title: 'Estado',
      options: [
        { id: 'all', label: 'Todos' },
        { id: 'none', label: 'Vacío' },
        { id: 'procesado', label: 'Procesado' },
        { id: 'error', label: 'Error' },
      ],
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
        { id: 'concept', label: 'Concepto' },
        { id: 'referenceNumber', label: 'Referencia' },
        { id: 'transactionType', label: 'Tipo transacción' },
        { id: 'origin', label: 'Origen' },
        { id: 'destination', label: 'Destino' },
        { id: 'status', label: 'Estado' },
      ],
      type: 'search-selection',
    },
    { id: 'search-text', options: [], type: 'search' },
  ]);
};
