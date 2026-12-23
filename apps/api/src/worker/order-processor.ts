import { Injectable, Logger } from '@nestjs/common';
import { DataSource, EntityManager, In } from 'typeorm';
import { OrderItem } from '../e-commerce/entity/order-item';
import { Order } from '../e-commerce/entity/order';
import { Payment } from '../e-commerce/entity/payment';
import { Product } from '../e-commerce/entity/product';
import { PaymentProvider } from './payment-provider';

/** Takes the payment for a new order, or cancels it and returns the stock. */
@Injectable()
export class OrderProcessor {
  private readonly logger = new Logger(OrderProcessor.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly payments: PaymentProvider,
  ) {}

  async process(orderId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      // The lock makes a second worker with the same message wait until this one is finished.
      const order = await manager.findOneOrFail(Order, {
        where: { id: orderId },
        lock: { mode: 'pessimistic_write' },
      });
      // The queue may deliver a message more than once.
      if (order.status !== 'pending') {
        this.logger.log(`Order ${order.number} is already ${order.status}`);
        return;
      }

      const { successful, transactionId } = await this.payments.charge(order.id, order.grandTotal);
      await manager.save(Payment, {
        order: { id: order.id },
        provider: 'other',
        status: successful ? 'captured' : 'failed',
        amount: order.grandTotal,
        currency: 'EUR',
        transactionId,
      });
      if (!successful) {
        await this.returnStock(manager, order.id);
      }

      order.status = successful ? 'paid' : 'cancelled';
      await manager.save(order);
      this.logger.log(`Order ${order.number} is ${order.status}`);
    });
  }

  private async returnStock(manager: EntityManager, orderId: string): Promise<void> {
    const items = await manager.find(OrderItem, {
      where: { order: { id: orderId } },
      relations: { product: true },
    });
    const quantities = new Map(items.map((item) => [item.product?.id, item.quantity]));
    // Same lock order as when the stock was reserved.
    const products = await manager.find(Product, {
      where: { id: In(items.flatMap((item) => item.product?.id ?? [])) },
      order: { id: 'ASC' },
      lock: { mode: 'pessimistic_write' },
    });
    for (const product of products) {
      product.stock += quantities.get(product.id) ?? 0;
    }
    await manager.save(products);
  }
}
