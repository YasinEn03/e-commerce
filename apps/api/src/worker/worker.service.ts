import { setTimeout as sleep } from 'node:timers/promises';
import {
  BeforeApplicationShutdown,
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { OrderCreated } from '../e-commerce/entity/outbox-message';
import { OrderProcessor } from './order-processor';
import { OrderQueue, QueueMessage } from './order-queue';
import { OutboxRelay } from './outbox-relay';

const POLL_INTERVAL_MS = 1_000;
const PAUSE_AFTER_ERROR_MS = 5_000;

/** Runs until the container is stopped: sends pending messages and processes received ones. */
@Injectable()
export class WorkerService implements OnApplicationBootstrap, BeforeApplicationShutdown {
  private readonly logger = new Logger(WorkerService.name);
  private readonly stop = new AbortController();
  private loops: Promise<void>[] = [];

  constructor(
    private readonly relay: OutboxRelay,
    private readonly queue: OrderQueue,
    private readonly processor: OrderProcessor,
  ) {}

  onApplicationBootstrap(): void {
    this.loops = [
      this.repeat(async () => {
        if ((await this.relay.sendPending()) === 0) {
          await this.pause(POLL_INTERVAL_MS);
        }
      }),
      this.repeat(async () => {
        for (const message of await this.queue.receive(this.stop.signal)) {
          await this.handle(message);
        }
      }),
    ];
  }

  /** Finishes the current message. The database is closed only after this. */
  async beforeApplicationShutdown(): Promise<void> {
    this.stop.abort();
    await Promise.all(this.loops);
  }

  private async handle({ body, receipt }: QueueMessage): Promise<void> {
    try {
      const { type, orderId } = JSON.parse(body) as OrderCreated;
      if (type !== 'order.created') {
        throw new Error(`Unknown message type ${String(type)}`);
      }
      await this.processor.process(orderId);
    } catch (error) {
      // Not deleted: the queue delivers it again, and after five attempts moves it to the queue for
      // failed messages.
      this.logger.error('Could not process a message', error);
      return;
    }
    await this.queue.delete(receipt);
  }

  private async repeat(step: () => Promise<void>): Promise<void> {
    while (!this.stop.signal.aborted) {
      try {
        await step();
      } catch (error) {
        if (!this.stop.signal.aborted) {
          this.logger.error('Trying again in a few seconds', error);
          await this.pause(PAUSE_AFTER_ERROR_MS);
        }
      }
    }
  }

  private async pause(milliseconds: number): Promise<void> {
    // Ends early when the container is stopped.
    await sleep(milliseconds, undefined, { signal: this.stop.signal }).catch(() => undefined);
  }
}
