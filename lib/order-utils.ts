/** Human-friendly, non-sequential order numbers, e.g. ORD-48712. */

const ORDER_NUMBER_PATTERN = /^ORD-\d{5}$/;

export function generateOrderNumber(random: () => number = Math.random): string {
  const n = 10000 + Math.floor(random() * 90000); // 10000–99999
  return `ORD-${n}`;
}

export function isValidOrderNumber(value: string): boolean {
  return ORDER_NUMBER_PATTERN.test(value);
}
