import { pgTable, text, serial, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===
export const presets = pgTable("presets", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  settings: jsonb("settings").notNull(), // Stores osc type, envelope, effects params
  createdAt: timestamp("created_at").defaultNow(),
});

// === BASE SCHEMAS ===
export const insertPresetSchema = createInsertSchema(presets).omit({ id: true, createdAt: true });

// === EXPLICIT API CONTRACT TYPES ===
export type Preset = typeof presets.$inferSelect;
export type InsertPreset = z.infer<typeof insertPresetSchema>;

export type CreatePresetRequest = InsertPreset;
export type PresetResponse = Preset;
export type PresetsListResponse = Preset[];

export interface PresetsQueryParams {
  search?: string;
}
