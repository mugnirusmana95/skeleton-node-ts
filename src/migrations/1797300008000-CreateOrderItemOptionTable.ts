import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateOrderItemOptionTable1797300008000 implements MigrationInterface {
    name = 'CreateOrderItemOptionTable1797300008000'
    tableSchema = 'sales'
    tableName = 'orderItemOptions'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "${this.tableSchema}"`)

        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "orderItemId" uuid NOT NULL,
                "menuMetaId" uuid NULL,
                "menuMetaOptionId" uuid NULL,
                "metaName" varchar NOT NULL,
                "optionName" varchar NOT NULL,
                "additionalPrice" integer NOT NULL DEFAULT 0,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "FK_${this.tableName}_orderItems_orderItemId"
                    FOREIGN KEY ("orderItemId")
                    REFERENCES "sales"."orderItems"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE,
                CONSTRAINT "FK_${this.tableName}_menuMetas_menuMetaId"
                    FOREIGN KEY ("menuMetaId")
                    REFERENCES "master"."menuMetas"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE,
                CONSTRAINT "FK_${this.tableName}_menuMetaOptions_menuMetaOptionId"
                    FOREIGN KEY ("menuMetaOptionId")
                    REFERENCES "master"."menuMetaOptions"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
            )`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
