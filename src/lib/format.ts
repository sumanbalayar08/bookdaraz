const nprFormatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** Formats a whole-NPR amount as `रु. 1,250`. */
export function formatNPR(amount: number): string {
  return `रु. ${nprFormatter.format(Math.round(amount))}`;
}
