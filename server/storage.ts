import { db } from "./db";
import {
  presets,
  type InsertPreset,
  type Preset,
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import { MemoryStorage } from "./storage-memory";

/**
 * IStorage - Interface defining data layer operations
 * Abstracts database layer for easier testing and potential future backends
 */
export interface IStorage {
  /** Get all presets, ordered by creation date (newest first) */
  getPresets(): Promise<Preset[]>;
  
  /** Get single preset by ID, returns undefined if not found */
  getPreset(id: number): Promise<Preset | undefined>;
  
  /** Create new preset with name and settings, returns created preset with ID */
  createPreset(preset: InsertPreset): Promise<Preset>;
  
  /** Delete preset by ID */
  deletePreset(id: number): Promise<void>;
}

/**
 * DatabaseStorage - Implementation using Drizzle ORM and PostgreSQL
 * All queries use prepared statements (SQL injection safe)
 */
export class DatabaseStorage implements IStorage {
  /**
   * Get all presets ordered by creation date (newest first)
   */
  async getPresets(): Promise<Preset[]> {
    if (!db) throw new Error("Database not initialized");
    return await db.select().from(presets).orderBy(desc(presets.createdAt));
  }

  /**
   * Get single preset by ID
   * @param id - Preset ID
   * @returns Preset object or undefined if not found
   */
  async getPreset(id: number): Promise<Preset | undefined> {
    if (!db) throw new Error("Database not initialized");
    const [preset] = await db.select().from(presets).where(eq(presets.id, id));
    return preset;
  }

  /**
   * Create new preset
   * @param insertPreset - Preset data { name, settings }
   * @returns Created preset with auto-generated ID and createdAt timestamp
   */
  async createPreset(insertPreset: InsertPreset): Promise<Preset> {
    if (!db) throw new Error("Database not initialized");
    const [preset] = await db.insert(presets).values(insertPreset).returning();
    return preset;
  }

  /**
   * Delete preset by ID
   * @param id - Preset ID to delete
   */
  async deletePreset(id: number): Promise<void> {
    if (!db) throw new Error("Database not initialized");
    await db.delete(presets).where(eq(presets.id, id));
  }
}

/**
 * Factory function to get appropriate storage implementation
 * Uses in-memory storage in development without DATABASE_URL
 * Uses PostgreSQL in production or with DATABASE_URL set
 */
function getStorage(): IStorage {
  if (!process.env.DATABASE_URL && process.env.USE_MEMORY_STORAGE !== "false") {
    console.log("📦 Using in-memory storage (for development only)");
    console.log("   To use PostgreSQL, set DATABASE_URL environment variable");
    return new MemoryStorage();
  }
  
  if (!db) {
    throw new Error("Database not initialized. Set DATABASE_URL environment variable.");
  }
  
  console.log("🗄️  Using PostgreSQL database");
  return new DatabaseStorage();
}

// Singleton instance for use throughout the application
export const storage = getStorage();
