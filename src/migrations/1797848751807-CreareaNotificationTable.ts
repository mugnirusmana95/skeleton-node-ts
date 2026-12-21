import { MigrationInterface, QueryRunner } from "typeorm";

export class CreareaNotificationTable1797848751807 implements MigrationInterface {
    name = 'CreareaNotificationTable1797848751807'
    tableSchema = 'notify'
    tableName = 'notifications'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "actorId" uuid NOT NULL,
                "actorType" varchar NOT NULL,
                "type" varchar(40) NOT NULL,
                "data" text NOT NULL,

                "readAt" TIMESTAMP WITH TIME ZONE NULL,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id")
            )`)

        await queryRunner.query(`CREATE INDEX "IDX_notifications_actor" ON "${this.tableSchema}"."${this.tableName}" ("actorType", "actorId", "createdAt")`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
