import { MigrationInterface, QueryRunner } from "typeorm";

export class CreareaChatRoomTable1797848560492 implements MigrationInterface {
    name = 'CreareaChatRoomTable1797848560492'
    tableSchema = 'notify'
    tableName = 'chatRooms'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "${this.tableSchema}"`)

        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "orderId" uuid NOT NULL,
                "status" integer NOT NULL DEFAULT 1,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "UQ_${this.tableName}_orderId"
                    UNIQUE ("orderId"),
                CONSTRAINT "FK_${this.tableName}_orders_orderId"
                    FOREIGN KEY ("orderId")
                    REFERENCES "sales"."orders"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
            )`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
