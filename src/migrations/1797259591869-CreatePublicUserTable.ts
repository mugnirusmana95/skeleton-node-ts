import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePublicUserTable1797259591869 implements MigrationInterface {
    name = 'CreatePublicUserTable1797259591869'
    tableSchema = 'public'
    tableName = 'publicUsers'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                
                "title" varchar NOT NULL,
                "name" varchar NOT NULL,
                "phoneCodeId" uuid NOT NULL,
                "phoneNumber" varchar NOT NULL,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,
                
                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "FK_${this.tableName}_phoneCodes_phoneCodeId"
                    FOREIGN KEY ("phoneCodeId") 
                    REFERENCES "master"."phoneCodes"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
            )`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
