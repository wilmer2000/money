import { Rule } from '../interfaces/rule.interface';

// First rule whose content appears in any of the given fields assigns its
// category. Rules without content or category are ignored.
export function matchRuleCategory(fields: readonly string[], rules: readonly Rule[]): string {
  const text = fields.join(' ').toLowerCase();
  const match = rules.find((rule) => {
    const content = rule.content.trim().toLowerCase();

    return content !== '' && text.includes(content);
  });

  return match?.categoryToUse ?? '';
}
