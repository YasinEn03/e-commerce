export interface QueueMessage {
  body: string;
  /** Needed to delete the message after it was processed. */
  receipt: string;
}

export abstract class OrderQueue {
  abstract send(body: string): Promise<void>;
  /** Waits for a while if the queue is empty. */
  abstract receive(signal: AbortSignal): Promise<QueueMessage[]>;
  abstract delete(receipt: string): Promise<void>;
}
