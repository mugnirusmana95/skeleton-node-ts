import { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateMenuGroupDisplayTable1797567176059 implements MigrationInterface {
    name = 'CreateMenuGroupDisplayTable1797567176059'
    tableSchema = 'master'
    tableName = 'menuGroupDisplays'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "menuGroupId" uuid NOT NULL,
                "sequence" integer NOT NULL,
                "startDate" TIMESTAMP WITH TIME ZONE NULL,
                "endDate" TIMESTAMP WITH TIME ZONE NULL,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "UQ_${this.tableName}_menuGroupId"
                    UNIQUE ("menuGroupId"),
                CONSTRAINT "UQ_${this.tableName}_sequence"
                    UNIQUE ("sequence") DEFERRABLE INITIALLY IMMEDIATE,
                CONSTRAINT "FK_${this.tableName}_menuGroups_menuGroupId"
                    FOREIGN KEY ("menuGroupId")
                    REFERENCES "master"."menuGroups"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
            )`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }
}