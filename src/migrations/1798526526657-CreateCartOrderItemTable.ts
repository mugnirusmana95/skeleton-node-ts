import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateCartOrderItemTable1798526526657 implements MigrationInterface {
    name = 'CreateCartOrderItemTable1798526526657'
    tableSchema = 'sales'
    tableName = 'cartOrderItems'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "publicUserId" uuid NULL,
                "userId" uuid NULL,
                "menuId" uuid NULL,
                "menuName" varchar NOT NULL,
                "basePrice" integer NOT NULL,
                "realPrice" integer NOT NULL,
                "servingType" integer NOT NULL,
                "qty" integer NOT NULL,
                "status" integer NOT NULL DEFAULT 1,
                "note" text NULL,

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
                CONSTRAINT "FK_${this.tableName}_users_userId"
                    FOREIGN KEY ("userId")
                    REFERENCES "public"."users"("id")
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
