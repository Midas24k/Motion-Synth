import type { InsertPreset, Preset } from "@shared/schema";
import type { IStorage } from "./storage";

/**
 * In-memory storage implementation for development without a database
 * Data is stored in memory and lost when the server restarts
 * Perfect for testing and prototyping
 */
export class MemoryStorage implements IStorage {
  private presets: Map<number, Preset> = new Map();
  private nextId: number = 1;

  /**
   * Get all presets ordered by creation date (newest first)
   */
  async getPresets(): Promise<Preset[]> {
    return Array.from(this.presets.values()).sort((a, b) => {
      const dateA = new Date(a.createdAt || 0).getTime();
      const dateB = new Date(b.createdAt || 0).getTime();
      return dateB - dateA; // Newest first
    });
  }

  /**
   * Get single preset by ID
   * @param id - Preset ID
   * @returns Preset object or undefined if not found
   */
  async getPreset(id: number): Promise<Preset | undefined> {
    return this.presets.get(id);
  }

  /**
   * Create new preset
   * @param insertPreset - Preset data { name, settings }
   * @returns Created preset with auto-generated ID and createdAt timestamp
   */
  async createPreset(insertPreset: InsertPreset): Promise<Preset> {
    const id = this.nextId++;
    const preset: Preset = {
      id,
      name: insertPreset.name,
      settings: insertPreset.settings,
      createdAt: new Date(),
    };
    this.presets.set(id, preset);
    return preset;
  }

  /**
   * Delete preset by ID
   * @param id - Preset ID to delete
   */
  async deletePreset(id: number): Promise<void> {
    this.presets.delete(id);
  }
}
