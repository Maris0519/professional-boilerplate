
import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateTasksTable1796500000000 implements MigrationInterface {
    name = 'CreateTasksTable1796500000000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE \`tasks\` (
                \`id\` int NOT NULL AUTO_INCREMENT,
                \`title\` varchar(255) NOT NULL,
                \`description\` text NULL,
                \`priority\` varchar(20) NOT NULL DEFAULT 'Medium',
                \`status\` varchar(20) NOT NULL DEFAULT 'Pending',
                \`dueDate\` date NULL,
                \`userId\` int NOT NULL,
                \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                INDEX \`IDX_tasks_userId\` (\`userId\`),
                PRIMARY KEY (\`id\`),
                CONSTRAINT \`FK_tasks_users\`
                    FOREIGN KEY (\`userId\`)
                    REFERENCES \`users\` (\`id\`)
                    ON DELETE CASCADE
            ) ENGINE=InnoDB
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE \`tasks\``);
    }
}
