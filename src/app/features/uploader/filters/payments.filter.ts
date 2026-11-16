import { Filter } from '../../../core/components/filters/filters.component';

export const PAYMENT_FILTERS = (): Filter[] => {
  return [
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
    { id: 'date', title: '', options: [], type: 'date-range' },
    {
      id: 'search-column',
      options: [
        { id: 'concept', label: 'Concepto' },
        { id: 'referenceNumber', label: 'Referencia' },
        { id: 'transactionType', label: 'Tipo' },
        { id: 'origin', label: 'Origen' },
        { id: 'destination', label: 'Destino' },
        { id: 'status', label: 'Estado' },
      ],
      type: 'search-selection',
    },
    { id: 'search-text', options: [], type: 'search' },
  ];
};
