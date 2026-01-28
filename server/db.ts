import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

/**
 * Database connection setup
 * In production, DATABASE_URL must be set to a PostgreSQL connection string
 * For development without a database, set USE_MEMORY_STORAGE=true
 */
if (!process.env.DATABASE_URL && process.env.USE_MEMORY_STORAGE !== "true") {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?\n" +
    "For local development without a database, set: USE_MEMORY_STORAGE=true"
  );
}

export const pool = process.env.DATABASE_URL 
  ? new Pool({ connectionString: process.env.DATABASE_URL })
  : null;

export const db = pool 
  ? drizzle(pool, { schema })
  : null;
