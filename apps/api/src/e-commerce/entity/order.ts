import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { numericTransformer } from '../../database/numeric-transformer';
import { OrderItem } from './order-item';
import { UserProfile } from './user-profile';
import { Payment } from './payment';
import { Shipment } from './shipment';

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Id of the customer at the login provider. */
  @Index()
  @Column({ length: 255 })
  customerId!: string;

  /** Only set once customers have a profile in the shop. */
  @ManyToOne(() => UserProfile, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'userId' })
  user?: UserProfile;

  @Index({ unique: true })
  @Column({ length: 24 })
  number!: string;

  @Column({ length: 20 })
  status!: 'pending' | 'paid' | 'shipped' | 'refunded' | 'cancelled';

  @Column({ type: 'jsonb' })
  billingAddress!: Record<string, any>;

  @Column({ type: 'jsonb' })
  shippingAddress!: Record<string, any>;

  @Column({ type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer })
  subTotal!: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer })
  taxTotal!: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer })
  shippingTotal!: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer })
  grandTotal!: number;

  @CreateDateColumn()
  placedAt!: Date;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: true })
  items!: OrderItem[];

  @OneToMany(() => Payment, (payment) => payment.order, { cascade: true })
  payments!: Payment[];

  @OneToMany(() => Shipment, (shipment) => shipment.order, { cascade: true })
  shipments!: Shipment[];
}
