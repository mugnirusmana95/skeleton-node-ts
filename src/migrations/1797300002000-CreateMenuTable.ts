import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateMenuTable1797300002000 implements MigrationInterface {
    name = 'CreateMenuTable1797300002000'
    tableSchema = 'master'
    tableName = 'menus'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "categoryId" uuid NULL,
                "fileId" uuid NULL,
                "name" varchar NOT NULL,
                "slug" varchar NOT NULL,
                "description" text NULL,
                "basePrice" integer NOT NULL DEFAULT 0,
                "realPrice" integer NULL DEFAULT 0,
                "isActive" boolean NOT NULL DEFAULT true,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "UQ_${this.tableName}_slug"
                    UNIQUE ("slug"),
                CONSTRAINT "FK_${this.tableName}_menuCategories_categoryId"
                    FOREIGN KEY ("categoryId")
                    REFERENCES "master"."menuCategories"("id")
                    ON DELETE SET NULL
                    ON UPDATE CASCADE,
                CONSTRAINT "FK_${this.tableName}_files_fileId"
                    FOREIGN KEY ("fileId")
                    REFERENCES "storage"."files"("id")
                    ON DELETE SET NULL
                    ON UPDATE CASCADE
            )`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
