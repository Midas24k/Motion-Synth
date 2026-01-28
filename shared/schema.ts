import { pgTable, text, serial, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

/**
 * synthStateSchema - Zod schema that validates all synth parameters
 * Used for:
 * - Saving presets (serializing SynthState to JSON)
 * - Loading presets (deserializing and validating JSON)
 * - API contract validation
 * 
 * All numeric ranges match the UI constraints for knobs
 */
export const synthStateSchema = z.object({
  oscillatorType: z.enum(["sine", "square", "sawtooth", "triangle"]),
  envelope: z.object({
    attack: z.number().min(0.01).max(2),
    decay: z.number().min(0.1).max(2),
    sustain: z.number().min(0).max(1),
    release: z.number().min(0.1).max(5),
  }),
  filter: z.object({
    frequency: z.number().min(20).max(10000),
    resonance: z.number().min(0).max(20),
  }),
  effects: z.object({
    delayTime: z.number().min(0).max(1),
    reverbDecay: z.number().min(0.1).max(5),
    distortion: z.number().min(0).max(1),
  }),
  masterVolume: z.number().min(-60).max(0),
});

/**
 * Presets table - PostgreSQL table for storing synthesizer presets
 * 
 * Schema:
 * - id: Auto-incrementing primary key
 * - name: User-friendly preset name (e.g., "Warm Pad")
 * - settings: JSONB column storing full SynthState as JSON
 * - createdAt: Timestamp when preset was created
 */
export const presets = pgTable("presets", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  settings: jsonb("settings").notNull(), // Stores osc type, envelope, effects params
  createdAt: timestamp("created_at").defaultNow(),
});

// Base schema for insert operations (omits auto-generated fields)
export const insertPresetSchema = createInsertSchema(presets).omit({ id: true, createdAt: true });

// === EXPLICIT API CONTRACT TYPES ===
// These types ensure type-safety between frontend and backend

/** Inferred from database schema on SELECT */
export type Preset = typeof presets.$inferSelect;

/** Inferred from insert schema (without id and createdAt) */
export type InsertPreset = z.infer<typeof insertPresetSchema>;

/** Inferred from synth state schema (for validation) */
export type SynthState = z.infer<typeof synthStateSchema>;

// Request/Response type aliases for API documentation
export type CreatePresetRequest = InsertPreset;
export type PresetResponse = Preset;
export type PresetsListResponse = Preset[];

/** Optional query parameters for preset searches */
export interface PresetsQueryParams {
  search?: string;
}
