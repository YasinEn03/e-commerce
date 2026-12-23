import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../../auth/auth-user';
import { CurrentUser } from '../../auth/current-user';
import { CreateOrderDto } from '../dto/order/create-order.dto';
import { PaginationDto } from '../dto/pagination.dto';
import { OrderService } from '../service/order.service';

/** Customers see their own orders, admins see all of them. */
@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly service: OrderService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() q: PaginationDto) {
    return this.service.findAll(user, q);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.service.findOne(user, id);
  }

  /** The answer has the status "pending". The payment follows in the background. */
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    return this.service.create(user, dto);
  }
}
