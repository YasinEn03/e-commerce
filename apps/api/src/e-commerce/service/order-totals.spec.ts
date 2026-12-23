import { lineTotal, orderTotals } from './order-totals';

describe('order totals', () => {
  it('adds amounts without rounding errors', () => {
    expect(lineTotal(1.1, 3)).toBe(3.3);
    expect(orderTotals([0.1, 0.2]).grandTotal).toBe(0.3);
  });

  it('shows the VAT that is included in the price', () => {
    expect(orderTotals([119])).toEqual({
      subTotal: 119,
      taxTotal: 19,
      shippingTotal: 0,
      grandTotal: 119,
    });
  });

  it('rounds the VAT to whole cents', () => {
    expect(orderTotals([9.99]).taxTotal).toBe(1.6);
  });
});
