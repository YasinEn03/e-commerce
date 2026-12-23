import { PartialType } from '@nestjs/swagger';
import { CreateProductDto } from './create-product.dto';

// Fields can be left out, but not set to null (except description).
export class UpdateProductDto extends PartialType(CreateProductDto, {
  skipNullProperties: false,
}) {}
