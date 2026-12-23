import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { PaginationDto } from '../dto/pagination.dto';
import { CreateProductDto } from '../dto/product/create-product.dto';
import { UpdateProductDto } from '../dto/product/update-product.dto';
import { Product } from '../entity/product';

const FOREIGN_KEY_VIOLATION = '23503';

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(Product)
    private readonly repo: Repository<Product>,
  ) {}

  async findAll({ page, limit }: PaginationDto) {
    const [items, total] = await this.repo.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      // The id keeps the order stable for products created at the same moment.
      order: { createdAt: 'DESC', id: 'ASC' },
    });

    return { total, page, limit, items };
  }

  async findOne(id: string): Promise<Product> {
    const product = await this.repo.findOneBy({ id });
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    return product;
  }

  create(dto: CreateProductDto): Promise<Product> {
    return this.repo.save(this.repo.create(dto));
  }

  async update(id: string, dto: UpdateProductDto): Promise<Product> {
    return this.repo.manager.transaction(async (manager) => {
      const products = manager.getRepository(Product);
      // The lock keeps an order from changing the stock between reading and saving.
      const product = await products.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!product) {
        throw new NotFoundException(`Product ${id} not found`);
      }
      // merge() skips fields that are missing in the request.
      return products.save(products.merge(product, dto));
    });
  }

  async remove(id: string): Promise<void> {
    const product = await this.findOne(id);
    try {
      await this.repo.remove(product);
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new ConflictException(`Product ${id} is still used in a cart or an order`);
      }
      throw error;
    }
  }
}

function isForeignKeyViolation(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string }).code === FOREIGN_KEY_VIOLATION
  );
}
