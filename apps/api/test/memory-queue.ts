import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { OrderQueue, QueueMessage } from '../src/worker/order-queue';

/** Stands in for SQS. Like SQS, it keeps a message until it is deleted. */
export class MemoryQueue extends OrderQueue {
  readonly messages: QueueMessage[] = [];
  isDown = false;

  send(body: string): Promise<void> {
    if (this.isDown) {
      return Promise.reject(new Error('queue is down'));
    }
    this.messages.push({ body, receipt: randomUUID() });
    return Promise.resolve();
  }

  async receive(): Promise<QueueMessage[]> {
    await sleep(10);
    return this.messages.slice(0, 5);
  }

  delete(receipt: string): Promise<void> {
    this.messages.splice(
      this.messages.findIndex((message) => message.receipt === receipt),
      1,
    );
    return Promise.resolve();
  }
}
