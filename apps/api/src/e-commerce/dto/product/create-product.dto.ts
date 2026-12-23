import { IsInt, IsNumber, IsOptional, IsString, Length, Max, Min } from 'class-validator';

export class CreateProductDto {
  @IsString()
  @Length(1, 200)
  title!: string;

  @IsString()
  @IsOptional()
  description?: string;

  // Upper limits match the database columns numeric(10,2) and integer.
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99_999_999.99)
  price!: number;

  @IsInt()
  @Min(0)
  @Max(2_147_483_647)
  stock!: number;
}
