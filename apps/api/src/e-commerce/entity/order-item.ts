import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { numericTransformer } from '../../database/numeric-transformer';
import { Order } from './order';
import { Product } from './product';
import { ProductVariant } from './product-variant';

@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn('uuid') id!: string;

  @ManyToOne(() => Order, (o) => o.items, { onDelete: 'CASCADE' })
  order!: Order;

  @ManyToOne(() => Product)
  product?: Product;

  @ManyToOne(() => ProductVariant, { nullable: true })
  variant?: ProductVariant;

  @Column()
  titleSnapshot!: string;

  @Column({ length: 64, nullable: true })
  skuSnapshot?: string;

  @Column({ type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer })
  unitPrice!: number;

  @Column({ type: 'int' })
  quantity!: number;

  @Column({ type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer })
  lineTotal!: number;
}
