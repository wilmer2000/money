import { Category } from '../enums/category.enum';
import { Option } from './option.interface';

export const CATEGORY_OPTIONS: Option[] = [
  // Expense
  { id: Category.Housing, label: 'Vivienda' },
  { id: Category.Utilities, label: 'Servicios' },
  { id: Category.Groceries, label: 'Supermercado' },
  { id: Category.DiningOut, label: 'Comida fuera' },
  { id: Category.Transport, label: 'Transporte' },
  { id: Category.Health, label: 'Salud' },
  { id: Category.Education, label: 'Educación' },
  { id: Category.Subscriptions, label: 'Suscripciones' },
  { id: Category.Shopping, label: 'Compras' },
  { id: Category.Leisure, label: 'Ocio' },
  { id: Category.PersonalCare, label: 'Cuidado personal' },
  { id: Category.TaxesAndInsurance, label: 'Impuestos y seguros' },
  { id: Category.BankFees, label: 'Comisiones bancarias' },
  { id: Category.Debt, label: 'Deuda' },
  { id: Category.CashNoDetail, label: 'Efectivo sin detalle' },
  { id: Category.Uncategorized, label: 'Sin categoría' },
  // Income
  { id: Category.Salary, label: 'Salario' },
  { id: Category.Freelance, label: 'Freelance' },
  { id: Category.RentCollected, label: 'Alquiler cobrado' },
  { id: Category.InterestDividends, label: 'Intereses y dividendos' },
  { id: Category.Refunds, label: 'Reembolsos' },
  { id: Category.Sales, label: 'Ventas' },
  { id: Category.ThirdPartyTransfers, label: 'Transferencias de terceros' },
  { id: Category.OtherIncome, label: 'Otros ingresos' },
];
