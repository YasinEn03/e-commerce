/** Prices include 19 % VAT, as usual for consumers in Germany. */
const VAT_PERCENT = 19;

export interface OrderTotals {
  subTotal: number;
  /** Already included in the other amounts. */
  taxTotal: number;
  shippingTotal: number;
  grandTotal: number;
}

/** Calculates in whole cents, because 0.1 + 0.2 is not exactly 0.3 with decimals. */
export function lineTotal(unitPrice: number, quantity: number): number {
  return (toCents(unitPrice) * quantity) / 100;
}

export function orderTotals(lineTotals: number[]): OrderTotals {
  const total = lineTotals.reduce((sum, line) => sum + toCents(line), 0);
  const tax = Math.round((total * VAT_PERCENT) / (100 + VAT_PERCENT));

  return {
    subTotal: total / 100,
    taxTotal: tax / 100,
    shippingTotal: 0,
    grandTotal: total / 100,
  };
}

function toCents(amount: number): number {
  return Math.round(amount * 100);
}
