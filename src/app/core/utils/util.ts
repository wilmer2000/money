import { CATEGORY_OPTIONS } from '../../shared/constants/category.constants';

export function categoryColor(category: string): string {
  const index = CATEGORY_OPTIONS.findIndex((option) => option.id === category);
  const seed =
    index >= 0
      ? index
      : [...category].reduce((hash, character) => hash + character.charCodeAt(0), 0);
  const hue = (seed * 137.508 + 8) % 360;

  return `hsl(${hue.toFixed(1)} 65% 52%)`;
}
