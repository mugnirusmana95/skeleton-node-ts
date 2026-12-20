import { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateMenuGroupTable1797560619993 implements MigrationInterface {
    name = 'CreateMenuGroupTable1797560619993'
    tableSchema = 'master'
    tableName = 'menuGroups'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "title" varchar NULL,
                "subtitle" varchar NULL,
                "note" text NULL,
                "layout" integer NOT NULL,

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
