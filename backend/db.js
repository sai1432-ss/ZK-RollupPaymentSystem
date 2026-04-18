import pkg from 'pg';
const { Pool } = pkg;
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  // Use environment variables provided by Docker or the .env file
  host: process.env.DB_HOST || 'postgres',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'zkrollup',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

export const runMigrations = async () => {
  // Use an absolute path relative to the backend root inside the container
  const migrationPath = path.join(process.cwd(), 'migrations', 'init.sql');
  
  if (!fs.existsSync(migrationPath)) {
    console.error(`❌ Migration file not found at: ${migrationPath}`);
    process.exit(1);
  }

  const sql = fs.readFileSync(migrationPath, 'utf8');
  let client;
  let retries = 5;

  while (retries > 0) {
    try {
      client = await pool.connect();
      console.log("🐘 Connected to PostgreSQL successfully.");
      
      await client.query(sql);
      console.log("✅ Database migrations completed successfully.");
      
      client.release();
      return; // Success
    } catch (err) {
      retries -= 1;
      console.log(`⚠️ DB Error: ${err.message}. Retrying... (${retries} left)`);
      if (retries === 0) {
        process.exit(1);
      }
      await new Promise(res => setTimeout(res, 5000));
    }
  }
};

export default pool;