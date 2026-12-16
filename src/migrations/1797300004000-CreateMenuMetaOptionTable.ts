import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateMenuMetaOptionTable1797300004000 implements MigrationInterface {
    name = 'CreateMenuMetaOptionTable1797300004000'
    tableSchema = 'master'
    tableName = 'menuMetaOptions'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "menuMetaId" uuid NULL,
                "name" varchar NOT NULL,
                "additionalPrice" integer NOT NULL DEFAULT 0,
                "isActive" boolean NOT NULL DEFAULT true,
                "sequence" integer NOT NULL DEFAULT 1,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "UQ_${this.tableName}_menuMetaId_sequence"
                    UNIQUE ("menuMetaId", "sequence")
                    DEFERRABLE INITIALLY IMMEDIATE,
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
