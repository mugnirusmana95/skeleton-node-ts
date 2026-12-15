
import { MigrationInterface, QueryRunner } from 'typeorm'

export class AlterUserTokenTable1797259956866 implements MigrationInterface {
    name = 'AlterUserTokenTable1797259956866'
    tableSchema = 'system'
    tableName = 'userTokens'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "${this.tableSchema}"."${this.tableName}"
                ALTER COLUMN "userId" DROP NOT NULL,
                ADD COLUMN "publicUserId" uuid NULL,
                ADD CONSTRAINT "FK_${this.tableName}_publicUsers_publicUserId"
                    FOREIGN KEY ("publicUserId")
                    REFERENCES "public"."publicUsers"("id")
                    ON DELETE CASCADE
                    ON UPDATE CASCADE
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "${this.tableSchema}"."${this.tableName}"
                DROP CONSTRAINT "FK_${this.tableName}_publicUsers_publicUserId",
                DROP COLUMN "publicUserId",
                ALTER COLUMN "userId" SET NOT NULL
        `)
    }
}
