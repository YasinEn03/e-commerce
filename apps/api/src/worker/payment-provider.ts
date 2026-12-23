import { Injectable } from '@nestjs/common';

export interface PaymentResult {
  successful: boolean;
  transactionId: string;
}

/**
 * Simulated: no money is moved. Declines amounts above 10,000 euros, to have both outcomes.
 *
 * A real provider must get the order id as idempotency key, so a repeated message never charges a
 * customer twice.
 */
@Injectable()
export class PaymentProvider {
  charge(orderId: string, amount: number): Promise<PaymentResult> {
    return Promise.resolve({
      successful: amount <= 10_000,
      transactionId: `simulated-${orderId}`,
    });
  }
}
