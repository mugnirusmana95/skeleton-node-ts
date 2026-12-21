import { MigrationInterface, QueryRunner } from 'typeorm'

export class AlterOrderItemTable1797849000000 implements MigrationInterface {
    name = 'AlterOrderItemTable1797849000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "sales"."orderItems" ADD COLUMN IF NOT EXISTS "realPrice" integer NOT NULL DEFAULT 0`)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "sales"."orderItems" DROP COLUMN IF EXISTS "realPrice"`)
    }
}
