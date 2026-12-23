import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1798051952386 implements MigrationInterface {
  name = 'InitialSchema1798051952386';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "address" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "type" character varying(16) NOT NULL,
                "street" character varying NOT NULL,
                "city" character varying NOT NULL,
                "state" character varying NOT NULL,
                "postalCode" character varying(16) NOT NULL,
                "country" character varying NOT NULL,
                "countryCode" character varying(2) NOT NULL,
                "isDefault" boolean NOT NULL DEFAULT false,
                CONSTRAINT "PK_d92de1f82754668b5f5f5dd4fd5" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "prices" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "currency" character varying(3) NOT NULL,
                "amount" numeric(10, 2) NOT NULL DEFAULT '0',
                "variantId" uuid,
                CONSTRAINT "PK_2e40b9e4e631a53cd514d82ccd2" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_751b139261d32eb077a9d71a9c" ON "prices" ("variantId", "currency")
        `);
    await queryRunner.query(`
            CREATE TABLE "product_image" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "url" text NOT NULL,
                "alt" text,
                "position" integer NOT NULL DEFAULT '0',
                "productId" uuid NOT NULL,
                "productVariantId" uuid,
                CONSTRAINT "PK_99d98a80f57857d51b5f63c8240" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "product" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "title" character varying(200) NOT NULL,
                "description" text,
                "isActive" boolean NOT NULL DEFAULT true,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "price" numeric(10, 2) NOT NULL,
                CONSTRAINT "PK_bebc9158e480b949565b4dc7a82" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "product_variants" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "sku" character varying(64) NOT NULL,
                "barcode" character varying(64),
                "isActive" boolean NOT NULL DEFAULT true,
                "compareAtPrice" numeric(10, 2) NOT NULL DEFAULT '0',
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "productId" uuid,
                CONSTRAINT "PK_281e3f2c55652d6a22c0aa59fd7" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_46f236f21640f9da218a063a86" ON "product_variants" ("sku")
        `);
    await queryRunner.query(`
            CREATE TABLE "cart_items" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "quantity" integer NOT NULL,
                "unitPrice" numeric(10, 2) NOT NULL,
                "lineTotal" numeric(10, 2) NOT NULL,
                "cartId" uuid,
                "variantId" uuid,
                CONSTRAINT "PK_6fccf5ec03c172d27a28a82928b" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_b6efb56bc53b16c85d8c987e62" ON "cart_items" ("cartId", "variantId")
        `);
    await queryRunner.query(`
            CREATE TABLE "user_profile" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "username" character varying(60) NOT NULL,
                "firstname" character varying(80) NOT NULL,
                "lastname" character varying(80) NOT NULL,
                "email" character varying(254) NOT NULL,
                "phoneNumber" character varying(32),
                "dateOfBirth" date NOT NULL,
                "salesCount" integer NOT NULL DEFAULT '0',
                "earnings" numeric(12, 2) NOT NULL DEFAULT '0',
                CONSTRAINT "PK_f44d0cd18cfd80b0fed7806c3b7" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_622345c51168e12eba4225a021" ON "user_profile" ("username")
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_e336cc51b61c40b1b1731308aa" ON "user_profile" ("email")
        `);
    await queryRunner.query(`
            CREATE TABLE "carts" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "currency" character varying(3) NOT NULL,
                "totalNet" numeric(10, 2) NOT NULL,
                "totalGross" numeric(10, 2) NOT NULL,
                "userId" uuid,
                CONSTRAINT "PK_b5f695a59f5ebb50af3c8160816" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "categories" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "name" character varying NOT NULL,
                "description" text,
                "path" text NOT NULL DEFAULT '',
                "parentId" uuid,
                CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "warehouses" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "name" character varying(120) NOT NULL,
                CONSTRAINT "PK_56ae21ee2432b2270b48867e4be" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "inventory" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "quantity" integer NOT NULL DEFAULT '0',
                "reserved" integer NOT NULL DEFAULT '0',
                "version" integer NOT NULL,
                "variant_id" uuid NOT NULL,
                "warehouse_id" uuid NOT NULL,
                CONSTRAINT "CHK_2b0330e203a27520e8f46293f8" CHECK ("reserved" <= "quantity"),
                CONSTRAINT "CHK_f635da50ed30a9e52cafd487d6" CHECK ("reserved" >= 0),
                CONSTRAINT "CHK_57c6a3eb67500d319c5716e02c" CHECK ("quantity" >= 0),
                CONSTRAINT "PK_82aa5da437c5bbfb80703b08309" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_985d7719cc4d78d72f45574883" ON "inventory" ("variant_id", "warehouse_id")
        `);
    await queryRunner.query(`
            CREATE TABLE "order_items" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "titleSnapshot" character varying NOT NULL,
                "skuSnapshot" character varying(64) NOT NULL,
                "unitPrice" numeric(10, 2) NOT NULL,
                "quantity" integer NOT NULL,
                "lineTotal" numeric(10, 2) NOT NULL,
                "orderId" uuid,
                "variantId" uuid,
                CONSTRAINT "PK_005269d8574e6fac0493715c308" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "payments" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "provider" character varying(20) NOT NULL,
                "status" character varying(16) NOT NULL,
                "amount" numeric(10, 2) NOT NULL,
                "currency" character varying(3) NOT NULL,
                "transactionId" character varying,
                "orderId" uuid,
                CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "shipments" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "carrier" character varying(40) NOT NULL,
                "trackingNo" character varying,
                "status" character varying(16) NOT NULL,
                "shippedAt" TIMESTAMP WITH TIME ZONE,
                "deliveredAt" TIMESTAMP WITH TIME ZONE,
                "orderId" uuid,
                CONSTRAINT "PK_6deda4532ac542a93eab214b564" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "orders" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "number" character varying(24) NOT NULL,
                "status" character varying(20) NOT NULL,
                "billingAddress" jsonb NOT NULL,
                "shippingAddress" jsonb NOT NULL,
                "subTotal" numeric(10, 2) NOT NULL,
                "taxTotal" numeric(10, 2) NOT NULL,
                "shippingTotal" numeric(10, 2) NOT NULL,
                "grandTotal" numeric(10, 2) NOT NULL,
                "placedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "userId" uuid NOT NULL,
                CONSTRAINT "PK_710e2d4957aa5878dfe94e4ac2f" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_4e174e347d448617acdf98fef0" ON "orders" ("number")
        `);
    await queryRunner.query(`
            CREATE TABLE "product_categories" (
                "categoriesId" uuid NOT NULL,
                "productId" uuid NOT NULL,
                CONSTRAINT "PK_1660e399bbcab2fd34fbb1583d8" PRIMARY KEY ("categoriesId", "productId")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_c642709e6ad4582ed11aca458f" ON "product_categories" ("categoriesId")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_6156a79599e274ee9d83b1de13" ON "product_categories" ("productId")
        `);
    await queryRunner.query(`
            ALTER TABLE "prices"
            ADD CONSTRAINT "FK_c145677376ffce39ca86439e01b" FOREIGN KEY ("variantId") REFERENCES "product_variants"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "product_image"
            ADD CONSTRAINT "FK_40ca0cd115ef1ff35351bed8da2" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "product_image"
            ADD CONSTRAINT "FK_c73b8527a67e80b2f5067582878" FOREIGN KEY ("productVariantId") REFERENCES "product_variants"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "product_variants"
            ADD CONSTRAINT "FK_f515690c571a03400a9876600b5" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "cart_items"
            ADD CONSTRAINT "FK_edd714311619a5ad09525045838" FOREIGN KEY ("cartId") REFERENCES "carts"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "cart_items"
            ADD CONSTRAINT "FK_5a27845bc2d79be6f1fa3d2c036" FOREIGN KEY ("variantId") REFERENCES "product_variants"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "carts"
            ADD CONSTRAINT "FK_69828a178f152f157dcf2f70a89" FOREIGN KEY ("userId") REFERENCES "user_profile"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "categories"
            ADD CONSTRAINT "FK_9a6f051e66982b5f0318981bcaa" FOREIGN KEY ("parentId") REFERENCES "categories"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "inventory"
            ADD CONSTRAINT "FK_ceba910e3505fc54c3c7f92c943" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "inventory"
            ADD CONSTRAINT "FK_5d9d73a4c5fe0202714a51e4649" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items"
            ADD CONSTRAINT "FK_f1d359a55923bb45b057fbdab0d" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items"
            ADD CONSTRAINT "FK_516736b9807228bb17b2d0a3e2a" FOREIGN KEY ("variantId") REFERENCES "product_variants"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "payments"
            ADD CONSTRAINT "FK_af929a5f2a400fdb6913b4967e1" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "shipments"
            ADD CONSTRAINT "FK_13ba957bcb616719a0dc3fca82f" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "orders"
            ADD CONSTRAINT "FK_151b79a83ba240b0cb31b2302d1" FOREIGN KEY ("userId") REFERENCES "user_profile"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "product_categories"
            ADD CONSTRAINT "FK_c642709e6ad4582ed11aca458f9" FOREIGN KEY ("categoriesId") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE
        `);
    await queryRunner.query(`
            ALTER TABLE "product_categories"
            ADD CONSTRAINT "FK_6156a79599e274ee9d83b1de139" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "product_categories" DROP CONSTRAINT "FK_6156a79599e274ee9d83b1de139"
        `);
    await queryRunner.query(`
            ALTER TABLE "product_categories" DROP CONSTRAINT "FK_c642709e6ad4582ed11aca458f9"
        `);
    await queryRunner.query(`
            ALTER TABLE "orders" DROP CONSTRAINT "FK_151b79a83ba240b0cb31b2302d1"
        `);
    await queryRunner.query(`
            ALTER TABLE "shipments" DROP CONSTRAINT "FK_13ba957bcb616719a0dc3fca82f"
        `);
    await queryRunner.query(`
            ALTER TABLE "payments" DROP CONSTRAINT "FK_af929a5f2a400fdb6913b4967e1"
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items" DROP CONSTRAINT "FK_516736b9807228bb17b2d0a3e2a"
        `);
    await queryRunner.query(`
            ALTER TABLE "order_items" DROP CONSTRAINT "FK_f1d359a55923bb45b057fbdab0d"
        `);
    await queryRunner.query(`
            ALTER TABLE "inventory" DROP CONSTRAINT "FK_5d9d73a4c5fe0202714a51e4649"
        `);
    await queryRunner.query(`
            ALTER TABLE "inventory" DROP CONSTRAINT "FK_ceba910e3505fc54c3c7f92c943"
        `);
    await queryRunner.query(`
            ALTER TABLE "categories" DROP CONSTRAINT "FK_9a6f051e66982b5f0318981bcaa"
        `);
    await queryRunner.query(`
            ALTER TABLE "carts" DROP CONSTRAINT "FK_69828a178f152f157dcf2f70a89"
        `);
    await queryRunner.query(`
            ALTER TABLE "cart_items" DROP CONSTRAINT "FK_5a27845bc2d79be6f1fa3d2c036"
        `);
    await queryRunner.query(`
            ALTER TABLE "cart_items" DROP CONSTRAINT "FK_edd714311619a5ad09525045838"
        `);
    await queryRunner.query(`
            ALTER TABLE "product_variants" DROP CONSTRAINT "FK_f515690c571a03400a9876600b5"
        `);
    await queryRunner.query(`
            ALTER TABLE "product_image" DROP CONSTRAINT "FK_c73b8527a67e80b2f5067582878"
        `);
    await queryRunner.query(`
            ALTER TABLE "product_image" DROP CONSTRAINT "FK_40ca0cd115ef1ff35351bed8da2"
        `);
    await queryRunner.query(`
            ALTER TABLE "prices" DROP CONSTRAINT "FK_c145677376ffce39ca86439e01b"
        `);
    await queryRunner.query(`
            DROP INDEX "IDX_6156a79599e274ee9d83b1de13"
        `);
    await queryRunner.query(`
            DROP INDEX "IDX_c642709e6ad4582ed11aca458f"
        `);
    await queryRunner.query(`
            DROP TABLE "product_categories"
        `);
    await queryRunner.query(`
            DROP INDEX "IDX_4e174e347d448617acdf98fef0"
        `);
    await queryRunner.query(`
            DROP TABLE "orders"
        `);
    await queryRunner.query(`
            DROP TABLE "shipments"
        `);
    await queryRunner.query(`
            DROP TABLE "payments"
        `);
    await queryRunner.query(`
            DROP TABLE "order_items"
        `);
    await queryRunner.query(`
            DROP INDEX "IDX_985d7719cc4d78d72f45574883"
        `);
    await queryRunner.query(`
            DROP TABLE "inventory"
        `);
    await queryRunner.query(`
            DROP TABLE "warehouses"
        `);
    await queryRunner.query(`
            DROP TABLE "categories"
        `);
    await queryRunner.query(`
            DROP TABLE "carts"
        `);
    await queryRunner.query(`
            DROP INDEX "IDX_e336cc51b61c40b1b1731308aa"
        `);
    await queryRunner.query(`
            DROP INDEX "IDX_622345c51168e12eba4225a021"
        `);
    await queryRunner.query(`
            DROP TABLE "user_profile"
        `);
    await queryRunner.query(`
            DROP INDEX "IDX_b6efb56bc53b16c85d8c987e62"
        `);
    await queryRunner.query(`
            DROP TABLE "cart_items"
        `);
    await queryRunner.query(`
            DROP INDEX "IDX_46f236f21640f9da218a063a86"
        `);
    await queryRunner.query(`
            DROP TABLE "product_variants"
        `);
    await queryRunner.query(`
            DROP TABLE "product"
        `);
    await queryRunner.query(`
            DROP TABLE "product_image"
        `);
    await queryRunner.query(`
            DROP INDEX "IDX_751b139261d32eb077a9d71a9c"
        `);
    await queryRunner.query(`
            DROP TABLE "prices"
        `);
    await queryRunner.query(`
            DROP TABLE "address"
        `);
  }
}
