# Money

Aplicación web para registrar y analizar transacciones financieras personales. Corre 100 % en el navegador: los datos se guardan en una base SQLite (compilada a WebAssembly con `sql.js`) cuyo binario persiste en IndexedDB.

## Stack

- Angular 21 (componentes standalone, signals, `OnPush`, control flow `@if`/`@for`).
- Tailwind CSS v4 vía `@tailwindcss/postcss` (utilidades sin prefijo `u-`).
- `sql.js` como motor SQLite en el navegador.
- `papaparse` para leer los CSV del banco.
- `rxjs` solo en la frontera con la lectura de archivos y el guardado.

## Funcionalidades

- **Panel** (`/`): totales de ingresos, gastos y balance calculados con `computed` sobre las transacciones.
- **Transacciones** (`/transactions`):
  - Tabla paginada (10 filas), orden por columna, búsqueda por columna y filtro por rango de fechas.
  - Tabla con scroll interno y cabecera fija.
  - Edición masiva de concepto, categoría, tipo y descripción; al aceptar se limpia la selección.
  - Vista "Duplicados" con el número de grupo de cada fila y borrado de las seleccionadas.
- **Importación CSV**: sube el archivo, detecta duplicados y guarda solo las filas nuevas. Un modal lista las omitidas indicando su origen (`Base de datos` o `CSV`).
- **Categorías y tipos** en `shared/constants`, con etiquetas en español y agrupación Gastos/Ingresos.

## Detección de duplicados

Dos filas son la misma transacción cuando coinciden **fecha, referencia, débito, crédito y saldo**. Cada campo se normaliza antes de comparar:

- **Fecha**: epoch, ISO o `dd/mm/yyyy` se reducen al día calendario (`dateOnly`).
- **Referencia**: `trim`, espacios colapsados y mayúsculas.
- **Montos**: `parseAmount` acepta `1234.56`, `"1.234,56"`, `"$1,234.56"`, `"(1.234,56)"` (negativo) y redondea a 2 decimales.

Lógica en `features/transactions/utils/duplicates.util.ts`:

- `findDuplicateGroups(rows)` agrupa la BD y devuelve los grupos con 2+ filas.
- `splitUploadRows(rows, existing)` separa las filas nuevas de las que chocan con la BD o con el propio CSV (la primera aparición gana).

## Componentes

Al declarar un computed si es extenso la función, definirla fuera y de modo prívate, computed es readonly por defecto:
```
nameVar = computed<T>(() => privateFn())

private privateFn(): T { ... }
```

## Estructura

```
src/app/
├── core/
│   ├── components/        tabla, paginador, modal, menú, rango de fechas
│   ├── repository/        RepositoryBase: CRUD y guardado en lote
│   ├── services/          SqlService (sql.js + IndexedDB), CsvService, ModalService
│   └── utils/             date.util.ts, amount.util.ts
├── features/
│   ├── dashboard/         panel de totales
│   └── transactions/
│       ├── components/    transactions, uploader, batch-edit, upload-duplicates
│       ├── interfaces/    transaction, duplicate-*, upload-*, batch-edit-data
│       ├── types/         duplicate-origin, search-column
│       ├── repository/    TransactionsRepository (tabla `transactions`)
│       ├── services/      TransactionsService (señal, duplicados, subida)
│       └── utils/         transaction-duplicates.util.ts
└── shared/                enums, constantes, pipes y utilidades comunes
```

Las interfaces, tipos y enums propios de una feature viven dentro de ella (`interfaces/`, `types/`, `enums/`); lo compartido queda en `shared/`.

## Modelo de datos

Tabla `transactions`:

| Campo         | Tipo | Notas                        |
| ------------- | ---- | ---------------------------- |
| `id`          | TEXT | PK, `crypto.randomUUID()`    |
| `date`        | TEXT | Fecha tal como llega del CSV |
| `reference`   | TEXT |                              |
| `concept`     | TEXT |                              |
| `description` | TEXT |                              |
| `debit`       | REAL |                              |
| `credit`      | REAL |                              |
| `balance`     | REAL |                              |
| `category`    | TEXT | id de `Category`             |
| `type`        | TEXT | id de `Type`                 |

`SqlService` crea la tabla y agrega las columnas faltantes (`category`, `type`) en bases antiguas.

## Requisitos

Node.js 20+ y npm 11.

## Desarrollo

```bash
npm install
npm start
```

La app queda en `http://localhost:4200/`.

## Build

```bash
npm run build
```

Genera los artefactos en `dist/money`, incluyendo `db/sql-wasm.wasm` copiado desde `node_modules/sql.js/dist/`.
