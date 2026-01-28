import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type PresetInput } from "@shared/routes";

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

export function usePreset(id: number) {
  return useQuery({
    queryKey: [api.presets.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.presets.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error('Failed to fetch preset');
      return api.presets.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

export function useCreatePreset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: PresetInput) => {
      const validated = api.presets.create.input.parse(data);
      const res = await fetch(api.presets.create.path, {
        method: api.presets.create.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.presets.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error('Failed to create preset');
      }
      return api.presets.create.responses[201].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.presets.list.path] }),
  });
}

export function useDeletePreset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.presets.delete.path, { id });
      const res = await fetch(url, { method: api.presets.delete.method, credentials: "include" });
      if (res.status === 404) throw new Error('Preset not found');
      if (!res.ok) throw new Error('Failed to delete preset');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.presets.list.path] }),
  });
}
