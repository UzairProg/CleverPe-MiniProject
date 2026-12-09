const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Convert integer paise to INR rupees (number).
 */
export function paiseToINR(paise) {
  return Math.round(Number(paise || 0)) / 100;
}

/**
 * Convert INR rupees to integer paise.
 */
export function inrToPaise(inr) {
  return Math.round(Number(inr || 0) * 100);
}

/**
 * Format integer paise as an INR string (e.g., "₹1,234.50").
 */
export function formatINR(paise) {
  return inrFormatter.format(paiseToINR(paise));
}
