# Plan: edición masiva de transacciones

## Objetivo

Permitir editar `concept`, `category`, `type` y `description` de varias transacciones a la vez,
partiendo de la selección existente en la tabla. Botón arriba de la tabla, alineado a la derecha,
deshabilitado cuando no hay selección.

## Decisiones

- Campos editables: `concept`, `category`, `type`, `description`. Nunca `id`, `date`, `debit`,
  `credit` ni `balance`.
- Flujo: modal con formulario dinámico (`ModalService`) y botón "Aceptar".
- Estado de selección: signal local en `TablePager` (no servicio central).
- Campo vacío en el formulario = conservar el valor actual.

## Estado actual relevante

- `Table` ya implementa selección: signal `selected: Set<unknown>`, `selectedCount`,
  `allPageSelected`, `somePageSelected`, y emite `selectionChange` con las claves.
- La selección persiste entre páginas porque `togglePage` solo afecta las filas visibles.
- `TablePager` reenvía `selectionChange` pero nadie lo consume.
- `ModalService.open({ component, data })` crea el componente dentro del modal y le setea el input
  `data`; `ModalService.action$` emite `{ id, action }` al pulsar Aceptar/Cerrar/Volver.
- `RepositoryBase<T>` ya tiene `findAll`, `find`, `save`, `remove`; falta un update masivo.

## Cambios

### 1. `src/app/core/components/table-pager/table-pager.component.ts`

- Signal `protected selectedKeys = signal<string[]>([])`.
- Computed `protected canEdit = computed(() => this.selectedKeys().length > 0)`.
- Output `editFields = output<{ ids: string[] }>()`.
- Escuchar la tabla: `(selectionChange)="selectedKeys.set($event)"`.
- Fila superior con `flex flex-row justify-end` y el botón:

```html
<div class="flex flex-row justify-end gap-2">
  <button
    type="button"
    [disabled]="!canEdit()"
    [attr.aria-disabled]="!canEdit()"
    class="h-9 px-4 rounded-md text-sm font-medium cursor-pointer bg-blue-600 text-white hover:bg-blue-700 transition disabled:opacity-40 disabled:cursor-not-allowed"
    (click)="openEdit()"
  >
    Editar {{ selectedKeys().length }}
  </button>
</div>
```

- `protected openEdit(): void { if (this.canEdit()) this.editFields.emit({ ids: this.selectedKeys() }); }`
- El botón solo aparece si `selectable()` es true (la tabla sin selección no lo necesita).

### 2. `src/app/core/repository/repository.base.ts`

Nuevo método de actualización masiva, una sola sentencia SQL:

```ts
updateFields(ids: string[], patch: Partial<T>): T[] {
  const keys = Object.keys(patch).filter((key) => key !== this.idColumn);

  if (ids.length === 0 || keys.length === 0) {
    return [];
  }

  const sql = `UPDATE ${this.table} SET ${keys.map((key) => `${this.column(key)} = ?`).join(', ')}
    WHERE ${this.column(this.idColumn)} IN (${ids.map(() => '?').join(', ')});`;
  const params = [
    ...keys.map((key) => this.param(patch[key as keyof T])),
    ...ids.map((id) => this.param(id)),
  ];

  this.sqlite.run(sql, params);
  await this.sqlite.persist();

  return this.findAll(this.defaultOrder);
}
```

Nota: `persist()` es async; evaluar si el método debe ser `async` o si se reutiliza el patrón
síncrono de `update()` (que no persiste). Mantener la coherencia con el resto del repositorio:
`update()` actual no llama `persist()`, así que `updateFields()` tampoco lo hace.

### 3. `src/app/features/transactions/services/transactions.service.ts`

```ts
editSelected(ids: string[], patch: Partial<Transaction>): void {
  this.repository.updateFields(ids, patch);
  this._transactions.set(this.repository.findAll());
}
```

### 4. `src/app/features/transactions/components/batch-edit/batch-edit.component.ts` (nuevo)

- Selector `app-batch-edit`, inline template, `OnPush`.
- `data = input<{ ids: string[]; fields?: Partial<Transaction> }>()`.
- Formulario reactivo (`ReactiveFormsModule`) con `concept`, `category`, `type`, `description`.
- Al pulsar Aceptar el `Modal` dispara `action$` con `ok`; el componente se suscribe filtrando por
  el `id` del modal y aplica:

```ts
const patch = Object.fromEntries(
  Object.entries(this.form.getRawValue()).filter(
    ([, value]) => value !== null && value.trim() !== '',
  ),
) as Partial<Transaction>;

this.transactionsService.editSelected(this.ids(), patch);
```

- Se desuscribe con `takeUntilDestroyed()`.
- El modal se abre con `buttons: { okButton: true, closeButton: true }` y `type: 'info'`.

### 5. `src/app/features/transactions/components/transactions/transactions.component.ts`

- Importar `ModalService` y `BatchEdit`.
- `(editFields)="openEdit($event)"` en `<app-table-pager>`.

```ts
openEdit({ ids }: { ids: string[] }): void {
  this.modal.open({
    title: 'Editar transacciones',
    subtitle: `${ids.length} transacciones seleccionadas`,
    type: 'info',
    component: BatchEdit,
    data: { ids },
  });
}
```

## Verificación

- `npm run build` (obligatorio según AGENTS.md).
- Comprobar en `dist/money/browser/styles-*.css` que existan `disabled:opacity-40`,
  `disabled:cursor-not-allowed` y `justify-end`.
- Prueba manual: sin selección el botón está deshabilitado; con 1+ filas se habilita; aplicar el
  patch actualiza solo los registros seleccionados y refresca la tabla.

## La plan de los reportes

### New files

- **`src/app/features/reports/services/general-report.service.ts`** — `GeneralReportService` (`provideIn: 'root'`)
  - Injects `TransactionsService`. Exposes one `computed` aggregating its `transactions()`.
  - Aggregations needed:
    - `monthlySeries`: last N months (bucket per month) → income and egress.
    - `categoryTotals`: `Map<category, amount>`, debit+credit.
    - `typeDistribution`: `Map<type, count>`.
  - Use the `date.util` helpers and amount util as needed.

### Modified files

- **`src/app/app.routes.ts`** — add `{ path: 'reports', loadComponent: () => Reports }` before the `**` wildcard redirect.
- **`src/app/app.config.ts`** — no change if the service is `providedIn: 'root'` (verify decorator).
- **`package.json`** — add `chart.js` (`^4`) plus `@types/chart.js`.
- **Menu** (`src/app/core/components/menu/menu.component.ts`) — add `<a ... routerLink="/reports">Reports</a>` in the `<nav>` template and `reports` in the `MenuEntry` union.

### New component

- **`src/app/features/reports/components/reports/reports.component.ts`** — `Reports` (selector: `app-reports`, `templateUrl: './reports.component.html'`).
- **`src/app/features/reports/components/reports/reports.component.html`** — markup: `<canvas id=...>` per graph, in `card` cards in a responsive grid (`grid-cols-1 sm:grid-cols-2` or `lg:grid-cols-3`).
- **Chart.js**: `import { Chart } from 'chart.js';` — `new Chart(canvas, { type: 'line' | 'bar' | 'doughnut', ... })`.
  - **Important**: canvases don't exist until Angular renders the DOM. Initialize the charts in `afterRenderEffect`/`ngAfterRender` (`OnPush` component) — otherwise `getElementById`/`querySelector` finds nothing and canvases stay empty.
  - On each render, `set()` the aggregated data in `computed()` → chart updates. To update, keep the instance and mutate its `data` labels (not recreating; `destroy()` first if recreating, to avoid leaks).
- **Colors**: import `src/app/shared/constants` and use the Tailwind palette `--color-primary-*`.
