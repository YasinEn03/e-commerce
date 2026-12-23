import { ConflictException, NotFoundException } from '@nestjs/common';
import { QueryFailedError, Repository } from 'typeorm';
import { Product } from '../entity/product';
import { ProductService } from './product.service';

describe('ProductService', () => {
  const repo = { findAndCount: jest.fn(), findOneBy: jest.fn(), remove: jest.fn() };
  const service = new ProductService(repo as unknown as Repository<Product>);

  beforeEach(() => jest.resetAllMocks());

  it('translates the page number into an offset', async () => {
    repo.findAndCount.mockResolvedValue([[], 41]);

    const result = await service.findAll({ page: 3, limit: 20 });

    expect(repo.findAndCount).toHaveBeenCalledWith(expect.objectContaining({ skip: 40, take: 20 }));
    expect(result).toEqual({ total: 41, page: 3, limit: 20, items: [] });
  });

  it('reports an unknown product as not found', async () => {
    repo.findOneBy.mockResolvedValue(null);

    await expect(service.findOne('x')).rejects.toThrow(NotFoundException);
    await expect(service.update('x', {})).rejects.toThrow(NotFoundException);
    await expect(service.remove('x')).rejects.toThrow(NotFoundException);
  });

  it('reports a product that is still in use as a conflict', async () => {
    repo.findOneBy.mockResolvedValue({ id: 'x' });
    const cause = Object.assign(new Error('foreign key'), { code: '23503' });
    repo.remove.mockRejectedValue(new QueryFailedError('DELETE', [], cause));

    await expect(service.remove('x')).rejects.toThrow(ConflictException);
  });

  it('does not hide other database errors', async () => {
    repo.findOneBy.mockResolvedValue({ id: 'x' });
    repo.remove.mockRejectedValue(new Error('connection lost'));

    await expect(service.remove('x')).rejects.toThrow('connection lost');
  });
});
