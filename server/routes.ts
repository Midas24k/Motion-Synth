import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

/**
 * registerRoutes - Set up all REST API endpoints
 * 
 * Endpoints:
 * - GET /api/presets - List all presets
 * - GET /api/presets/:id - Get single preset
 * - POST /api/presets - Create preset
 * - DELETE /api/presets/:id - Delete preset
 */
export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // ============================================
  // PRESET ENDPOINTS
  // ============================================
  
  /**
   * GET /api/presets
   * Fetch all presets sorted by creation date (newest first)
   * Response: 200 - Array of Preset objects
   */
  app.get(api.presets.list.path, async (req, res) => {
    const presets = await storage.getPresets();
    res.json(presets);
  });

  /**
   * GET /api/presets/:id
   * Fetch single preset by ID
   * Response: 200 - Preset object, 404 - Not found
   */
  app.get(api.presets.get.path, async (req, res) => {
    const preset = await storage.getPreset(Number(req.params.id));
    if (!preset) {
      return res.status(404).json({ message: 'Preset not found' });
    }
    res.json(preset);
  });

  /**
   * POST /api/presets
   * Create new preset with name and settings
   * Request body: { name: string, settings: object }
   * Response: 201 - Created Preset, 400 - Validation error
   */
  app.post(api.presets.create.path, async (req, res) => {
    try {
      // Validate request against schema
      const input = api.presets.create.input.parse(req.body);
      const preset = await storage.createPreset(input);
      res.status(201).json(preset);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  /**
   * DELETE /api/presets/:id
   * Delete preset by ID
   * Response: 204 - No content (success), 404 - Not found
   */
  app.delete(api.presets.delete.path, async (req, res) => {
    await storage.deletePreset(Number(req.params.id));
    res.status(204).send();
  });

  // Initialize database with default presets if empty
  await seedDatabase();

  return httpServer;
}

/**
 * seedDatabase - Populate database with default presets on startup if empty
 * Only runs if no presets exist (safe to call multiple times)
 * 
 * Default presets provide example sounds for users to experiment with
 */
export async function seedDatabase() {
  const existing = await storage.getPresets();
  if (existing.length === 0) {
    // Default Saw - Classic bright synth sound
    await storage.createPreset({
      name: "Default Saw",
      settings: {
        oscillatorType: "sawtooth",
        envelope: { attack: 0.1, decay: 0.2, sustain: 0.5, release: 0.8 },
        filter: { frequency: 2000, resonance: 1 },
        effects: { delayTime: 0.1, reverbDecay: 0.1, distortion: 0 }
      }
    });
    
    // Space Pad - Ambient pad with long decay
    await storage.createPreset({
      name: "Space Pad",
      settings: {
        oscillatorType: "fmsine",
        envelope: { attack: 0.8, decay: 0.5, sustain: 0.8, release: 2.0 },
        filter: { frequency: 1500, resonance: 2 },
        effects: { delayTime: 0.4, reverbDecay: 0.6, distortion: 0 }
      }
    });
  }
}
