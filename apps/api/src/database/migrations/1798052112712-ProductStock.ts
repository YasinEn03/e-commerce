import { MigrationInterface, QueryRunner } from 'typeorm';

export class ProductStock1798052112712 implements MigrationInterface {
  name = 'ProductStock1798052112712';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "product_image" DROP CONSTRAINT "FK_c73b8527a67e80b2f5067582878"
        `);
    await queryRunner.query(`
            ALTER TABLE "product_image" DROP CONSTRAINT "FK_40ca0cd115ef1ff35351bed8da2"
        `);
    await queryRunner.query(`
            ALTER TABLE "product"
            ADD "stock" integer NOT NULL DEFAULT '0'
        `);
    await queryRunner.query(`
            ALTER TABLE "product"
            ADD CONSTRAINT "CHK_35f9a18fbac915618a6c3e435b" CHECK ("stock" >= 0)
        `);
    await queryRunner.query(`
            ALTER TABLE "product_image"
            ADD CONSTRAINT "FK_40ca0cd115ef1ff35351bed8da2" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "product_image"
            ADD CONSTRAINT "FK_c73b8527a67e80b2f5067582878" FOREIGN KEY ("productVariantId") REFERENCES "product_variants"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "product_image" DROP CONSTRAINT "FK_c73b8527a67e80b2f5067582878"
        `);
    await queryRunner.query(`
            ALTER TABLE "product_image" DROP CONSTRAINT "FK_40ca0cd115ef1ff35351bed8da2"
        `);
    await queryRunner.query(`
            ALTER TABLE "product" DROP CONSTRAINT "CHK_35f9a18fbac915618a6c3e435b"
        `);
    await queryRunner.query(`
            ALTER TABLE "product" DROP COLUMN "stock"
        `);
    await queryRunner.query(`
            ALTER TABLE "product_image"
            ADD CONSTRAINT "FK_40ca0cd115ef1ff35351bed8da2" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "product_image"
            ADD CONSTRAINT "FK_c73b8527a67e80b2f5067582878" FOREIGN KEY ("productVariantId") REFERENCES "product_variants"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
  }
}
