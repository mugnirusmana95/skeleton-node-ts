import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateOrderTable1797300006000 implements MigrationInterface {
    name = 'CreateOrderTable1797300006000'
    tableSchema = 'sales'
    tableName = 'orders'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "${this.tableSchema}"`)

        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "orderNumber" varchar NOT NULL,
                "tableId" uuid NOT NULL,
                "publicUserId" uuid NULL,
                "publicUserName" varchar NULL,
                "status" integer NOT NULL DEFAULT 1,
                "note" text NULL,

                "confirmedAt" TIMESTAMP WITH TIME ZONE NULL,
                "completedAt" TIMESTAMP WITH TIME ZONE NULL,
                "cancelledAt" TIMESTAMP WITH TIME ZONE NULL,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "UQ_${this.tableName}_orderNumber"
                    UNIQUE ("orderNumber"),
                CONSTRAINT "FK_${this.tableName}_tables_tableId"
                    FOREIGN KEY ("tableId")
                    REFERENCES "master"."tables"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE,
                CONSTRAINT "FK_${this.tableName}_publicUsers_publicUserId"
                    FOREIGN KEY ("publicUserId")
                    REFERENCES "public"."publicUsers"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
            )`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
