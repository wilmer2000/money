import { Option } from '../constants/option.interface';

export interface OptionGroup {
  label: string;
  options: Option[];
}

export function groupOptions(options: Option[]): OptionGroup[] {
  const groups = new Map<string, Option[]>();

  for (const option of options) {
    const label = option.group ?? '';
    const group = groups.get(label);

    if (group) {
      group.push(option);
    } else {
      groups.set(label, [option]);
    }
  }

  return [...groups].map(([label, options]) => ({ label, options }));
}
