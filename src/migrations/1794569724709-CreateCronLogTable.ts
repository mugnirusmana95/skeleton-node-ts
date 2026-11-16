import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateCronLogTable1794569724709 implements MigrationInterface {
    name = 'CreateCronLogTable1794569724709'
    tableSchema = 'system'
    tableName = 'cronLogs'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "name" varchar NOT NULL,
                "status" varchar NOT NULL,                
                "startedAt" TIMESTAMP WITH TIME ZONE NULL,
                "finishedAt" TIMESTAMP WITH TIME ZONE NULL,
                "durationMs" INTEGER NULL,
                "errorName" varchar NULL,
                "errorMessage" varchar NULL,
                "errorStack" varchar NULL,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,
                
                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id")
            )`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
