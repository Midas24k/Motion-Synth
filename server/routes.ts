import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // === PRESETS ===
  app.get(api.presets.list.path, async (req, res) => {
    const presets = await storage.getPresets();
    res.json(presets);
  });

  app.get(api.presets.get.path, async (req, res) => {
    const preset = await storage.getPreset(Number(req.params.id));
    if (!preset) {
      return res.status(404).json({ message: 'Preset not found' });
    }
    res.json(preset);
  });

  app.post(api.presets.create.path, async (req, res) => {
    try {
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

  app.delete(api.presets.delete.path, async (req, res) => {
    await storage.deletePreset(Number(req.params.id));
    res.status(204).send();
  });

  // Seed on startup
  await seedDatabase();

  return httpServer;
}

// Seed function to be called in index.ts if needed, or we can just rely on user input
export async function seedDatabase() {
  const existing = await storage.getPresets();
  if (existing.length === 0) {
    await storage.createPreset({
      name: "Default Saw",
      settings: {
        oscillator: { type: "sawtooth" },
        envelope: { attack: 0.1, decay: 0.2, sustain: 0.5, release: 0.8 },
        effects: { delay: 0.1, reverb: 0.1 }
      }
    });
    await storage.createPreset({
      name: "Space Pad",
      settings: {
        oscillator: { type: "fmsine" },
        envelope: { attack: 0.8, decay: 0.5, sustain: 0.8, release: 2.0 },
        effects: { delay: 0.4, reverb: 0.6 }
      }
    });
  }
}
