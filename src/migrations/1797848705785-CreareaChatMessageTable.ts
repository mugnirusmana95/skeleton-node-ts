import { MigrationInterface, QueryRunner } from "typeorm";

export class CreareaChatMessageTable1797848705785 implements MigrationInterface {
    name = 'CreareaChatMessageTable1797848705785'
    tableSchema = 'notify'
    tableName = 'chatMessages'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "${this.tableSchema}"."${this.tableName}" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),

                "roomId" uuid NOT NULL,
                "roomMemberId" uuid NOT NULL,
                "clientMessageId" varchar NOT NULL,
                "body" text NOT NULL,

                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deletedAt" TIMESTAMP WITH TIME ZONE NULL,

                CONSTRAINT "PK_${this.tableName}_id"
                    PRIMARY KEY ("id"),
                CONSTRAINT "UQ_${this.tableName}_client"
                    UNIQUE ("roomId", "roomMemberId", "clientMessageId"),
                CONSTRAINT "FK_${this.tableName}_chatRooms_roomId"
                    FOREIGN KEY ("roomId")
                    REFERENCES "notify"."chatRooms"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE,
                CONSTRAINT "FK_${this.tableName}_chatMembers_roomMemberId"
                    FOREIGN KEY ("roomMemberId")
                    REFERENCES "notify"."chatMembers"("id")
                    ON DELETE NO ACTION
                    ON UPDATE CASCADE
            )`)

        await queryRunner.query(`CREATE INDEX "IDX_chatMessages_room" ON "${this.tableSchema}"."${this.tableName}" ("roomId", "createdAt")`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "${this.tableSchema}"."${this.tableName}"`)
    }

}
