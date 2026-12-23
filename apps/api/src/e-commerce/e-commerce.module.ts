import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersController } from './controller/orders.controller';
import { ProductsController } from './controller/products.controller';
import { Product } from './entity/product';
import { OrderService } from './service/order.service';
import { ProductService } from './service/product.service';

@Module({
  imports: [TypeOrmModule.forFeature([Product])],
  controllers: [ProductsController, OrdersController],
  providers: [ProductService, OrderService],
})
export class ECommerceModule {}
