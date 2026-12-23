import {
  DeleteMessageCommand,
  ReceiveMessageCommand,
  SendMessageCommand,
  SQSClient,
} from '@aws-sdk/client-sqs';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WorkerEnvironment } from '../config/environment';
import { OrderQueue, QueueMessage } from './order-queue';

@Injectable()
export class SqsOrderQueue extends OrderQueue {
  // Region and permissions come from the environment, on AWS from the role of the container.
  private readonly client = new SQSClient();
  private readonly url: string;

  constructor(config: ConfigService<WorkerEnvironment, true>) {
    super();
    this.url = config.getOrThrow('ORDER_QUEUE_URL', { infer: true });
  }

  async send(body: string): Promise<void> {
    await this.client.send(new SendMessageCommand({ QueueUrl: this.url, MessageBody: body }));
  }

  async receive(signal: AbortSignal): Promise<QueueMessage[]> {
    const { Messages = [] } = await this.client.send(
      new ReceiveMessageCommand({
        QueueUrl: this.url,
        MaxNumberOfMessages: 5,
        WaitTimeSeconds: 20,
      }),
      { abortSignal: signal },
    );
    return Messages.map(({ Body = '', ReceiptHandle = '' }) => ({
      body: Body,
      receipt: ReceiptHandle,
    }));
  }

  async delete(receipt: string): Promise<void> {
    await this.client.send(
      new DeleteMessageCommand({ QueueUrl: this.url, ReceiptHandle: receipt }),
    );
  }
}
