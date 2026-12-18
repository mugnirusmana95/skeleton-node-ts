import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateOrderItemStatusHistoryTable1797558771524 implements MigrationInterface {
    name = 'CreateOrderItemStatusHistoryTable1797558771524'
    tableSchema = 'sales'
    tableName = 'orderItemStatusHistories'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "orderItemId" uuid NOT NULL,
                "status" integer NOT NULL DEFAULT 1,
                "updatedBy" uuid NULL,
                "updatedByName" varchar NOT NULL,
                "updatedByRoleName" varchar NOT NULL,
                "note" text NULL,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "FK_${this.tableName}_orderItems_orderItemId"
                    FOREIGN KEY ("orderItemId")
                    REFERENCES "sales"."orderItems"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
            )`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
