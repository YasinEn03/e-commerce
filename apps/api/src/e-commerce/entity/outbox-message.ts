import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/**
 * A message that still has to be sent to the queue.
 *
 * It is saved in the same transaction as the order. So there is never an order without a message or
 * a message without an order, even if the API crashes. The worker sends it and deletes it here.
 */
@Entity('outbox_messages')
export class OutboxMessage {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'jsonb' })
  body!: OrderCreated;

  @Index()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}

export interface OrderCreated {
  type: 'order.created';
  orderId: string;
}
