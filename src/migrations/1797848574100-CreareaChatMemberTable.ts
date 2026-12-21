import { MigrationInterface, QueryRunner } from "typeorm";

export class CreareaChatMemberTable1797848574100 implements MigrationInterface {
    name = 'CreareaChatMemberTable1797848574100'
    tableSchema = 'notify'
    tableName = 'chatMembers'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "roomId" uuid NOT NULL,
                "actorType" varchar NOT NULL,
                "actorId" uuid NOT NULL,
                "actorName" varchar NOT NULL,
                "role" VARCHAR NOT NULL,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "UQ_${this.tableName}_actor"
                    UNIQUE ("roomId", "actorType", "actorId"),
                CONSTRAINT "FK_${this.tableName}_chatRooms_roomId"
                    FOREIGN KEY ("roomId")
                    REFERENCES "notify"."chatRooms"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
            )`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
