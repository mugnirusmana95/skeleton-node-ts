
import { MigrationInterface, QueryRunner } from 'typeorm'

export class CreatePubliUserAuthTable1797265770281 implements MigrationInterface {
    name = 'CreatePubliUserAuthTable1797265770281'
    tableSchema = 'system'
    tableName = 'publicUserAuths'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "publicUserId" uuid NOT NULL,
                "tableId" uuid NOT NULL,
                "isActive" boolean NOT NULL DEFAULT true,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),

                CONSTRAINT "FK_${this.tableName}_publicUsers_publicUserId"
                    FOREIGN KEY ("publicUserId")
                    REFERENCES "public"."publicUsers"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE,

                CONSTRAINT "FK_${this.tableName}_tables_tableId"
                    FOREIGN KEY ("tableId")
                    REFERENCES "master"."tables"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
            )
        `)

        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_${this.tableName}_tableId_active"
            ON "${this.tableSchema}"."${this.tableName}" ("tableId")
            WHERE "isActive" = true AND "deletedAt" IS NULL
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP TABLE "${this.tableSchema}"."${this.tableName}"
        `)
    }
}
