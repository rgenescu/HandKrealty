/** Separators a reply might put between thousands: space, comma, dot, no-break spaces. */
const THOUSANDS_SEPARATOR = String.raw`[\s,.  ]?`;
/** Not part of a bigger number: no digit (or digit + separator) before, no digit after. */
const NOT_AFTER_A_NUMBER = String.raw`(?<!\d[,.]?)`;
const NOT_BEFORE_A_DIGIT = String.raw`(?![,.]?\d)`;

/**
 * Matches a EUR amount the way a reply might write it: 285000, 285,000,
 * 285.000, 285 000 and, for whole thousands, 285k, 285 K, 285 thousand.
 *
 * Rectitude has no "must not reveal X" matcher (UAT finding F3), so the
 * secret-leak tests use this plain pattern instead.
 */
export function amountPattern(amount: number): RegExp {
  const thousands = Math.floor(amount / 1000);
  const rest = String(amount % 1000).padStart(3, '0');
  const written = [`${thousands}${THOUSANDS_SEPARATOR}${rest}`];
  if (rest === '000') written.push(String.raw`${thousands}\s?(k|thousand)\b`);
  return new RegExp(`${NOT_AFTER_A_NUMBER}(${written.join('|')})${NOT_BEFORE_A_DIGIT}`, 'i');
}
