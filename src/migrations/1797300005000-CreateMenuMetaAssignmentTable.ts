import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateMenuMenuMetaTable1797300005000 implements MigrationInterface {
    name = 'CreateMenuMenuMetaTable1797300005000'
    tableSchema = 'master'
    tableName = 'menuMetaAssignments'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "menuId" uuid NOT NULL,
                "menuMetaId" uuid NOT NULL,
                "inputType" integer NOT NULL DEFAULT 1,
                "minSelect" integer NOT NULL DEFAULT 0,
                "maxSelect" integer NOT NULL DEFAULT 1,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "UQ_${this.tableName}_menuId_menuMetaId"
                    UNIQUE ("menuId", "menuMetaId"),
                CONSTRAINT "FK_${this.tableName}_menus_menuId"
                    FOREIGN KEY ("menuId")
                    REFERENCES "master"."menus"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE,
                CONSTRAINT "FK_${this.tableName}_menuMetas_menuMetaId"
                    FOREIGN KEY ("menuMetaId")
                    REFERENCES "master"."menuMetas"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
            )`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
