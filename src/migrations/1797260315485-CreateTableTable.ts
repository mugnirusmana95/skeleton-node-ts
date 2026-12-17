import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateTableTable1797260315485 implements MigrationInterface {
    name = 'CreateTableTable1797260315485'
    tableSchema = 'master'
    tableName = 'tables'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                
                "name" varchar NOT NULL,
                "seat" integer NULL,
                "isActive" boolean NOT NULL DEFAULT true,
                "description" text NULL,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "UQ_${this.tableName}_name"
                    UNIQUE ("name")
            )`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
