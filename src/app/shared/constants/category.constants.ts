import { Category } from '../enums/category.enum';
import { Option } from './option.interface';

export const CATEGORY_OPTIONS: Option[] = [
  // Expense
  { id: Category.Housing, label: 'Vivienda', group: 'Gastos' },
  { id: Category.Utilities, label: 'Servicios', group: 'Gastos' },
  { id: Category.Internet, label: 'Internet', group: 'Gastos' },
  { id: Category.Groceries, label: 'Supermercado', group: 'Gastos' },
  { id: Category.DiningOut, label: 'Comida fuera', group: 'Gastos' },
  { id: Category.Transport, label: 'Transporte', group: 'Gastos' },
  { id: Category.Health, label: 'Salud', group: 'Gastos' },
  { id: Category.Education, label: 'Educación', group: 'Gastos' },
  { id: Category.Subscriptions, label: 'Suscripciones', group: 'Gastos' },
  { id: Category.Shopping, label: 'Compras', group: 'Gastos' },
  { id: Category.Leisure, label: 'Ocio', group: 'Gastos' },
  { id: Category.PersonalCare, label: 'Cuidado personal', group: 'Gastos' },
  { id: Category.Pets, label: 'Mascotas', group: 'Gastos' },
  { id: Category.TaxesAndInsurance, label: 'Impuestos y seguros', group: 'Gastos' },
  { id: Category.BankFees, label: 'Comisiones bancarias', group: 'Gastos' },
  { id: Category.Debt, label: 'Deuda', group: 'Gastos' },
  { id: Category.CreditCards, label: 'Tarjetas de crédito', group: 'Gastos' },
  { id: Category.CashNoDetail, label: 'Efectivo sin detalle', group: 'Gastos' },
  { id: Category.Uncategorized, label: 'Sin categoría', group: 'Gastos' },
  // Income
  { id: Category.Salary, label: 'Salario', group: 'Ingresos' },
  { id: Category.Freelance, label: 'Freelance', group: 'Ingresos' },
  { id: Category.RentCollected, label: 'Alquiler cobrado', group: 'Ingresos' },
  { id: Category.InterestDividends, label: 'Intereses y dividendos', group: 'Ingresos' },
  { id: Category.Refunds, label: 'Reembolsos', group: 'Ingresos' },
  { id: Category.Sales, label: 'Ventas', group: 'Ingresos' },
  { id: Category.ThirdPartyTransfers, label: 'Transferencias de terceros', group: 'Ingresos' },
  { id: Category.OtherIncome, label: 'Otros ingresos', group: 'Ingresos' },
];
