import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAdvancedFeatures1702311000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add columns to cells table for territory levels
        await queryRunner.query(`
      ALTER TABLE cells
      ADD COLUMN IF NOT EXISTS level INTEGER DEFAULT 1,
      ADD COLUMN IF NOT EXISTS strength_points INTEGER DEFAULT 100,
      ADD COLUMN IF NOT EXISTS last_visited TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    `);

        // Add columns to players table for level system
        await queryRunner.query(`
      ALTER TABLE players
      ADD COLUMN IF NOT EXISTS total_xp INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS skill_points INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS explorer_tier INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS defender_tier INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS conqueror_tier INTEGER DEFAULT 0
    `);

        // Create indexes for performance
        await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_cells_level ON cells(level);
      CREATE INDEX IF NOT EXISTS idx_cells_last_visited ON cells(last_visited);
      CREATE INDEX IF NOT EXISTS idx_cells_strength ON cells(strength_points);
      CREATE INDEX IF NOT EXISTS idx_players_xp ON players(total_xp DESC);
    `);

        console.log('Advanced features migration completed');
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove indexes
        await queryRunner.query(`
      DROP INDEX IF EXISTS idx_cells_level;
      DROP INDEX IF EXISTS idx_cells_last_visited;
      DROP INDEX IF EXISTS idx_cells_strength;
      DROP INDEX IF EXISTS idx_players_xp;
    `);

        // Remove columns from players
        await queryRunner.query(`
      ALTER TABLE players
      DROP COLUMN IF EXISTS total_xp,
      DROP COLUMN IF EXISTS skill_points,
      DROP COLUMN IF EXISTS explorer_tier,
      DROP COLUMN IF EXISTS defender_tier,
      DROP COLUMN IF EXISTS conqueror_tier
    `);

        // Remove columns from cells
        await queryRunner.query(`
      ALTER TABLE cells
      DROP COLUMN IF EXISTS level,
      DROP COLUMN IF EXISTS strength_points,
      DROP COLUMN IF EXISTS last_visited
    `);

        console.log('Advanced features migration rolled back');
    }
}
