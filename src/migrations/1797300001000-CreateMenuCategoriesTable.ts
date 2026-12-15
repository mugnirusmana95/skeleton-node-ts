import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateMenuCategoriesTable1797300001000 implements MigrationInterface {
    name = 'CreateMenuCategoriesTable1797300001000'
    tableSchema = 'master'
    tableName = 'menuCategories'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "name" varchar NOT NULL,
                "isActive" boolean NOT NULL DEFAULT true,
                "description" text NULL,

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
