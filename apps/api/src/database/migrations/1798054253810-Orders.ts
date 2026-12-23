import { MigrationInterface, QueryRunner } from 'typeorm';

export class Orders1798054253810 implements MigrationInterface {
  name = 'Orders1798054253810';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "outbox_messages" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "body" jsonb NOT NULL,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_0171348f527c64b137e4d4f5b66" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_30e5007974e542e1a72e684a4f" ON "outbox_messages" ("createdAt")
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items"
            ADD "productId" uuid
        `);
    await queryRunner.query(`
            ALTER TABLE "orders"
            ADD "customerId" character varying(255) NOT NULL
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items"
            ALTER COLUMN "skuSnapshot" DROP NOT NULL
        `);
    await queryRunner.query(`
            ALTER TABLE "orders" DROP CONSTRAINT "FK_151b79a83ba240b0cb31b2302d1"
        `);
    await queryRunner.query(`
            ALTER TABLE "orders"
            ALTER COLUMN "userId" DROP NOT NULL
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_e5de51ca888d8b1f5ac25799dd" ON "orders" ("customerId")
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items"
            ADD CONSTRAINT "FK_cdb99c05982d5191ac8465ac010" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "orders"
            ADD CONSTRAINT "FK_151b79a83ba240b0cb31b2302d1" FOREIGN KEY ("userId") REFERENCES "user_profile"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "orders" DROP CONSTRAINT "FK_151b79a83ba240b0cb31b2302d1"
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items" DROP CONSTRAINT "FK_cdb99c05982d5191ac8465ac010"
        `);
    await queryRunner.query(`
            DROP INDEX "IDX_e5de51ca888d8b1f5ac25799dd"
        `);
    await queryRunner.query(`
            ALTER TABLE "orders"
            ALTER COLUMN "userId"
            SET NOT NULL
        `);
    await queryRunner.query(`
            ALTER TABLE "orders"
            ADD CONSTRAINT "FK_151b79a83ba240b0cb31b2302d1" FOREIGN KEY ("userId") REFERENCES "user_profile"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items"
            ALTER COLUMN "skuSnapshot"
            SET NOT NULL
        `);
    await queryRunner.query(`
            ALTER TABLE "orders" DROP COLUMN "customerId"
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items" DROP COLUMN "productId"
        `);
    await queryRunner.query(`
            DROP INDEX "IDX_30e5007974e542e1a72e684a4f"
        `);
    await queryRunner.query(`
            DROP TABLE "outbox_messages"
        `);
  }
}
