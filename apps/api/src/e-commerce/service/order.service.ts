import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager, In } from 'typeorm';
import { AuthUser } from '../../auth/auth-user';
import { CreateOrderDto, OrderItemDto } from '../dto/order/create-order.dto';
import { PaginationDto } from '../dto/pagination.dto';
import { OrderItem } from '../entity/order-item';
import { Order } from '../entity/order';
import { OutboxMessage } from '../entity/outbox-message';
import { Product } from '../entity/product';
import { lineTotal, orderTotals } from './order-totals';

// The largest value the numeric(10,2) columns can store.
const MAX_AMOUNT = 99_999_999.99;

@Injectable()
export class OrderService {
  constructor(private readonly dataSource: DataSource) {}

  /** Reserves the stock, saves the order and its message. All of it happens, or nothing. */
  create(user: AuthUser, dto: CreateOrderDto): Promise<Order> {
    return this.dataSource.transaction(async (manager) => {
      const items = await this.reserve(manager, dto.items);
      const totals = orderTotals(items.map((item) => item.lineTotal));
      if (totals.grandTotal > MAX_AMOUNT) {
        throw new BadRequestException('The order total is too high');
      }

      const order = await manager.save(
        manager.create(Order, {
          ...totals,
          number: createOrderNumber(),
          customerId: user.id,
          status: 'pending',
          billingAddress: { ...dto.billing },
          shippingAddress: { ...dto.shipping },
          items,
        }),
      );
      await manager.save(OutboxMessage, { body: { type: 'order.created', orderId: order.id } });
      return order;
    });
  }

  async findAll(user: AuthUser, { page, limit }: PaginationDto) {
    const [items, total] = await this.dataSource.getRepository(Order).findAndCount({
      where: visibleTo(user),
      skip: (page - 1) * limit,
      take: limit,
      order: { placedAt: 'DESC', id: 'ASC' },
    });
    return { total, page, limit, items };
  }

  async findOne(user: AuthUser, id: string): Promise<Order> {
    const order = await this.dataSource.getRepository(Order).findOne({
      where: { ...visibleTo(user), id },
      relations: { items: true, payments: true },
    });
    // Also for orders of other customers, so nobody can find out which ids exist.
    if (!order) {
      throw new NotFoundException(`Order ${id} not found`);
    }
    return order;
  }

  private async reserve(manager: EntityManager, wanted: OrderItemDto[]): Promise<OrderItem[]> {
    // Locks the products, so two customers can't buy the last one at the same time. Always in the
    // same order, so two orders never wait for each other.
    const products = await manager.find(Product, {
      where: { id: In(wanted.map((item) => item.productId)), isActive: true },
      order: { id: 'ASC' },
      lock: { mode: 'pessimistic_write' },
    });

    const items = wanted.map(({ productId, quantity }) => {
      const product = products.find(({ id }) => id === productId);
      if (!product) {
        throw new NotFoundException(`Product ${productId} not found`);
      }
      if (product.stock < quantity) {
        throw new ConflictException(`Only ${product.stock} of "${product.title}" left`);
      }
      product.stock -= quantity;

      return manager.create(OrderItem, {
        product: { id: product.id },
        titleSnapshot: product.title,
        unitPrice: product.price,
        quantity,
        lineTotal: lineTotal(product.price, quantity),
      });
    });

    await manager.save(products);
    return items;
  }
}

function visibleTo(user: AuthUser): { customerId?: string } {
  return user.roles.includes('admin') ? {} : { customerId: user.id };
}

/** For example ORD-20261223-9F3A61C2B4. Random, so it doesn't reveal the number of orders. */
function createOrderNumber(): string {
  const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  return `ORD-${date}-${randomBytes(5).toString('hex').toUpperCase()}`;
}
