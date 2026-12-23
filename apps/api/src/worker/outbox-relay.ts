import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { OutboxMessage } from '../e-commerce/entity/outbox-message';
import { OrderQueue } from './order-queue';

/** Moves messages from the database to the queue. */
@Injectable()
export class OutboxRelay {
  constructor(
    private readonly dataSource: DataSource,
    private readonly queue: OrderQueue,
  ) {}

  /**
   * Returns how many messages were sent. After a crash between sending and deleting, a message is
   * sent again, which is why processing it twice must be harmless.
   */
  sendPending(): Promise<number> {
    return this.dataSource.transaction(async (manager) => {
      const messages = await manager.find(OutboxMessage, {
        order: { createdAt: 'ASC' },
        take: 10,
        // Several workers can run at once: each one skips what another is already sending.
        lock: { mode: 'pessimistic_write', onLocked: 'skip_locked' },
      });
      for (const message of messages) {
        await this.queue.send(JSON.stringify(message.body));
      }
      await manager.remove(messages);
      return messages.length;
    });
  }
}
