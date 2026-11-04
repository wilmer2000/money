export interface DefaultCategory {
  id: string;
  name: string;
  icon: string;
}

// Seed for the categories table. The ids match the values already stored in the
// legacy transactions.category column, so the backfill can link old rows.
export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  // Expense
  { id: 'HOUSING', name: 'Vivienda', icon: '🏠' },
  { id: 'UTILITIES', name: 'Servicios', icon: '💡' },
  { id: 'INTERNET', name: 'Internet', icon: '🌐' },
  { id: 'GROCERIES', name: 'Supermercado', icon: '🛒' },
  { id: 'DINING_OUT', name: 'Comida fuera', icon: '🍽️' },
  { id: 'TRANSPORT', name: 'Transporte', icon: '🚗' },
  { id: 'HEALTH', name: 'Salud', icon: '🩺' },
  { id: 'EDUCATION', name: 'Educación', icon: '🎓' },
  { id: 'SUBSCRIPTIONS', name: 'Suscripciones', icon: '🔄' },
  { id: 'SHOPPING', name: 'Compras', icon: '🛍️' },
  { id: 'LEISURE', name: 'Ocio', icon: '🎬' },
  { id: 'PERSONAL_CARE', name: 'Cuidado personal', icon: '💇' },
  { id: 'PETS', name: 'Mascotas', icon: '🐾' },
  { id: 'TAXES_AND_INSURANCE', name: 'Impuestos y seguros', icon: '🧾' },
  { id: 'BANK_FEES', name: 'Comisiones bancarias', icon: '🏦' },
  { id: 'DEBT', name: 'Deuda', icon: '📉' },
  { id: 'CREDIT_CARDS', name: 'Tarjetas de crédito', icon: '💳' },
  { id: 'CASH_NO_DETAIL', name: 'Efectivo sin detalle', icon: '💵' },
  { id: 'UNCATEGORIZED', name: 'Sin categoría', icon: '❓' },
  // Income
  { id: 'SALARY', name: 'Salario', icon: '💼' },
  { id: 'FREELANCE', name: 'Freelance', icon: '🧑‍💻' },
  { id: 'RENT_COLLECTED', name: 'Alquiler cobrado', icon: '🏘️' },
  { id: 'INTEREST_DIVIDENDS', name: 'Intereses y dividendos', icon: '📈' },
  { id: 'REFUNDS', name: 'Reembolsos', icon: '↩️' },
  { id: 'SALES', name: 'Ventas', icon: '🏷️' },
  { id: 'THIRD_PARTY_TRANSFERS', name: 'Transferencias de terceros', icon: '🤝' },
  { id: 'OTHER_INCOME', name: 'Otros ingresos', icon: '➕' },
];
