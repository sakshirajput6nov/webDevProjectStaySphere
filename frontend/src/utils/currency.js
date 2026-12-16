const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/**
 * Formats a numeric rupee amount according to Indian numbering system (e.g. ₹1,25,000).
 */
export function formatINR(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) {
    return inrFormatter.format(0);
  }
  return inrFormatter.format(Math.round(numeric));
}
