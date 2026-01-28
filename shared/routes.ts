import { z } from 'zod';
import { insertPresetSchema, presets } from './schema';

/**
 * Shared API route definitions with type contracts
 * This file ensures frontend and backend have consistent API shape
 * Zod schemas validate all requests/responses
 */

// ============================================
// SHARED ERROR SCHEMAS
// ============================================
/** Validation error response (400 Bad Request) */
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  // Not found error response (404 Not Found)
  notFound: z.object({
    message: z.string(),
  }),
  // Server error response (500 Internal Server Error)
  internal: z.object({
    message: z.string(),
  }),
};

// ============================================
// API CONTRACT
// ============================================
/**
 * API route definitions with full type contracts
 * Each endpoint specifies: HTTP method, path, input schema, response schemas
 * 
 * Preset endpoints:
 * - GET /api/presets - List all presets
 * - GET /api/presets/:id - Get single preset
 * - POST /api/presets - Create new preset
 * - DELETE /api/presets/:id - Delete preset
 */
export const api = {
  presets: {
    // GET /api/presets - Fetch all presets
    list: {
      method: 'GET' as const,
      path: '/api/presets',
      input: z.object({
        search: z.string().optional(), // Optional search query
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof presets.$inferSelect>()), // Array of Preset objects
      },
    },
    
    // GET /api/presets/:id - Fetch single preset by ID
    get: {
      method: 'GET' as const,
      path: '/api/presets/:id',
      responses: {
        200: z.custom<typeof presets.$inferSelect>(), // Preset object
        404: errorSchemas.notFound, // Preset not found
      },
    },
    
    // POST /api/presets - Create new preset
    create: {
      method: 'POST' as const,
      path: '/api/presets',
      input: insertPresetSchema, // Validates { name, settings }
      responses: {
        201: z.custom<typeof presets.$inferSelect>(), // Created preset with ID and timestamp
        400: errorSchemas.validation, // Validation error
      },
    },
    
    // DELETE /api/presets/:id - Delete preset
    delete: {
      method: 'DELETE' as const,
      path: '/api/presets/:id',
      responses: {
        204: z.void(), // No content (successful deletion)
        404: errorSchemas.notFound, // Preset not found
      },
    },
  },
};

// ============================================
// URL BUILDER
// ============================================
/**
 * buildUrl - Replaces path parameters with actual values
 * Example: buildUrl("/api/presets/:id", { id: 123 }) => "/api/presets/123"
 * 
 * @param path - Template path with :paramName placeholders
 * @param params - Object with parameter values
 * @returns - Full URL with parameters substituted
 */
export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

// ============================================
// TYPE EXPORTS
// ============================================
/** Input type for creating presets */
export type PresetInput = z.infer<typeof api.presets.create.input>;
/** Response type for single preset */
export type PresetResponse = z.infer<typeof api.presets.create.responses[201]>;
/** Response type for preset list */
export type PresetsListResponse = z.infer<typeof api.presets.list.responses[200]>;
