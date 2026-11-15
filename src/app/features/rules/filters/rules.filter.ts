import { Filter } from '../../../core/components/filters/filters.component';
import { RULE_TYPE_OPTIONS } from '../interfaces/rule.interface';

export const RULE_FILTERS: Filter[] = [
  { id: 'createDate', title: 'Fecha', options: [], type: 'date-range' },
  { id: 'content', title: 'Contenido', options: [], type: 'text' },
  {
    id: 'type',
    title: 'Tipo',
    options: [{ id: 'all', label: 'Todos' }, ...RULE_TYPE_OPTIONS],
    type: 'single',
  },
  {
    id: 'active',
    title: 'Estado',
    options: [
      { id: 'all', label: 'Todas' },
      { id: 'true', label: 'Activas' },
      { id: 'false', label: 'Inactivas' },
    ],
    type: 'single',
  },
];
