import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateOrderItemTable1797300007000 implements MigrationInterface {
    name = 'CreateOrderItemTable1797300007000'
    tableSchema = 'sales'
    tableName = 'orderItems'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "${this.tableSchema}"`)

        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "orderId" uuid NOT NULL,
                "menuId" uuid NULL,
                "menuName" varchar NOT NULL,
                "basePrice" integer NOT NULL,
                "qty" integer NOT NULL,
                "status" integer NOT NULL DEFAULT 1,
                "note" text NULL,

                "confirmedAt" TIMESTAMP WITH TIME ZONE NULL,
                "paidAt" TIMESTAMP WITH TIME ZONE NULL,
                "completedAt" TIMESTAMP WITH TIME ZONE NULL,
                "cancelledAt" TIMESTAMP WITH TIME ZONE NULL,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "FK_${this.tableName}_orders_orderId"
                    FOREIGN KEY ("orderId")
                    REFERENCES "sales"."orders"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE,
                CONSTRAINT "FK_${this.tableName}_menus_menuId"
                    FOREIGN KEY ("menuId")
                    REFERENCES "master"."menus"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
            )`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
