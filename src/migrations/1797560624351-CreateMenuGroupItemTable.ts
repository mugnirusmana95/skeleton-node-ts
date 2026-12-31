import { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateMenuGroupItemTable1797560624351 implements MigrationInterface {
    name = 'CreateMenuGroupItemTable1797560624351'
    tableSchema = 'master'
    tableName = 'menuGroupItems'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "menuGroupId" uuid NOT NULL,
                "menuId" uuid NOT NULL,
                "sequence" integer NOT NULL DEFAULT 1,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "UQ_${this.tableName}_menuGroupId_sequence"
                    UNIQUE ("menuGroupId", "sequence")
                    DEFERRABLE INITIALLY IMMEDIATE,
                CONSTRAINT "UQ_${this.tableName}_menuGroups_menuId"
                    UNIQUE ("menuGroupId", "menuId"),
                CONSTRAINT "FK_${this.tableName}_menuGroups_menuGroupId"
                    FOREIGN KEY ("menuGroupId")
                    REFERENCES "master"."menuGroups"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE,
                CONSTRAINT "FK_${this.tableName}_menus_menuId"
                    FOREIGN KEY ("menuId")
                    REFERENCES "master"."menus"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
            )`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
