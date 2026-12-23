import { Address } from '../e-commerce/entity/address';
import { Cart } from '../e-commerce/entity/cart';
import { CartItem } from '../e-commerce/entity/cart-item';
import { Category } from '../e-commerce/entity/category';
import { Inventory } from '../e-commerce/entity/inventory';
import { Order } from '../e-commerce/entity/order';
import { OrderItem } from '../e-commerce/entity/order-item';
import { OutboxMessage } from '../e-commerce/entity/outbox-message';
import { Payment } from '../e-commerce/entity/payment';
import { Price } from '../e-commerce/entity/price';
import { Product } from '../e-commerce/entity/product';
import { ProductImage } from '../e-commerce/entity/product-image';
import { ProductVariant } from '../e-commerce/entity/product-variant';
import { Shipment } from '../e-commerce/entity/shipment';
import { UserProfile } from '../e-commerce/entity/user-profile';
import { Warehouse } from '../e-commerce/entity/warehouse';

export const entities = [
  Address,
  Cart,
  CartItem,
  Category,
  Inventory,
  Order,
  OrderItem,
  OutboxMessage,
  Payment,
  Price,
  Product,
  ProductImage,
  ProductVariant,
  Shipment,
  UserProfile,
  Warehouse,
];
