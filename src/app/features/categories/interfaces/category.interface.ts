export interface Category {
  id: string;
  name: string;
  description: string;
  icon: string;
}

// Deleting a category reassigns its transactions here.
export const UNCATEGORIZED_ID = 'UNCATEGORIZED';
