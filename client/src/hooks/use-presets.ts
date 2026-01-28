import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type PresetInput } from "@shared/routes";
import { synthStateSchema, type SynthState } from "@shared/schema";

/**
 * validatePresetSettings - Validates preset JSON against SynthState schema
 * Ensures all required fields exist with valid ranges
 * Returns validation result with data or error message
 * 
 * @param settings - Unknown data to validate (from JSON)
 * @returns { success: true, data } or { success: false, error: string }
 */
export function validatePresetSettings(settings: unknown): 
  | { success: true; data: SynthState }
  | { success: false; error: string } 
{
  try {
    const validated = synthStateSchema.parse(settings);
    return { success: true, data: validated };
  } catch (err) {
    if (err instanceof Error) {
      return { success: false, error: `Invalid preset format: ${err.message}` };
    }
    return { success: false, error: "Invalid preset format" };
  }
}

/**
 * usePresets - React Query hook to fetch all saved presets
 * Fetches from GET /api/presets
 * 
 * @returns { data: Preset[], isLoading, error, ... }
 */
export function usePresets() {
  return useQuery({
    queryKey: [api.presets.list.path],
    queryFn: async () => {
      const res = await fetch(api.presets.list.path, { credentials: "include" });
      if (!res.ok) throw new Error('Failed to fetch presets');
      return api.presets.list.responses[200].parse(await res.json());
    },
  });
}

/**
 * usePreset - React Query hook to fetch a single preset by ID
 * Returns null if preset not found (404)
 * 
 * @param id - Preset ID to fetch
 * @returns { data: Preset | null, isLoading, error, ... }
 */
export function usePreset(id: number) {
  return useQuery({
    queryKey: [api.presets.get.path, id], // Include ID in cache key
    queryFn: async () => {
      const url = buildUrl(api.presets.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error('Failed to fetch preset');
      return api.presets.get.responses[200].parse(await res.json());
    },
    enabled: !!id, // Only run query if ID provided
  });
}

/**
 * useCreatePreset - Mutation hook to save current synth state as a new preset
 * POST to /api/presets with name and settings
 * Automatically refetches preset list on success
 * 
 * @returns { mutate, isPending, isError, error, ... }
 */
export function useCreatePreset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: PresetInput) => {
      // Validate input against schema before sending
      const validated = api.presets.create.input.parse(data);
      const res = await fetch(api.presets.create.path, {
        method: api.presets.create.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) {
        // Handle validation errors from server
        if (res.status === 400) {
          const error = api.presets.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error('Failed to create preset');
      }
      return api.presets.create.responses[201].parse(await res.json());
    },
    // Refetch preset list after successful save
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.presets.list.path] }),
  });
}

/**
 * useDeletePreset - Mutation hook to delete a preset by ID
 * DELETE /api/presets/:id
 * Automatically refetches preset list on success
 * 
 * @returns { mutate, isPending, isError, error, ... }
 */
export function useDeletePreset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.presets.delete.path, { id });
      const res = await fetch(url, { method: api.presets.delete.method, credentials: "include" });
      if (res.status === 404) throw new Error('Preset not found');
      if (!res.ok) throw new Error('Failed to delete preset');
    },
    // Refetch preset list after successful deletion
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.presets.list.path] }),
  });
}
