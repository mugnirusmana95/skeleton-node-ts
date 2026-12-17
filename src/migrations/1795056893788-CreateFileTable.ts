import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateFileTable1795056893788 implements MigrationInterface {
    name = 'CreateFileTable1795056893788'
    tableSchema = 'storage'
    tableName = 'files'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "${this.tableSchema}"`)

        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "name" varchar NOT NULL,
                "originalFileName" varchar NOT NULL,
                "extension" varchar NOT NULL,
                "mimeType" varchar NOT NULL,
                "size" BIGINT NOT NULL,
                "path" varchar NOT NULL,
                "isActive" boolean NOT NULL DEFAULT true,
                "checksum" varchar NOT NULL,
                "createdBy" uuid NULL,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,
                
                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "UQ_${this.tableName}_name"
                    UNIQUE ("name"),
                CONSTRAINT "FK_${this.tableName}_createdBy_users_id"
                    FOREIGN KEY ("createdBy") 
                    REFERENCES "public"."users"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
            )`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
