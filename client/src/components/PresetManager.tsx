import { useState } from "react";
import { usePresets, useCreatePreset, useDeletePreset, validatePresetSettings } from "@/hooks/use-presets";
import { useAudio } from "@/hooks/use-audio";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Save, Trash2, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function PresetManager() {
  const { data: presets, isLoading } = usePresets();
  const { mutate: savePreset, isPending: isSaving } = useCreatePreset();
  const { mutate: deletePreset, isPending: isDeleting } = useDeletePreset();
  const { state, updateState } = useAudio();
  const { toast } = useToast();
  
  const [open, setOpen] = useState(false);
  const [newPresetName, setNewPresetName] = useState("");

  const handleSave = () => {
    if (!newPresetName.trim()) return;
    
    // Zod schema expects `settings` as jsonb (any JSON serializable)
    // We cast it to unknown first to satisfy TS, schema validation happens in hook
    savePreset({
      name: newPresetName,
      settings: state as unknown as any, 
    }, {
      onSuccess: () => {
        setNewPresetName("");
        toast({ title: "Saved", description: "Preset saved successfully." });
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Error", description: err.message });
      }
    });
  };

  const handleLoad = (presetSettings: any) => {
    // Validate preset settings before applying
    const validation = validatePresetSettings(presetSettings);
    
    if (!validation.success) {
      toast({ 
        variant: "destructive", 
        title: "Invalid Preset", 
        description: validation.error 
      });
      return;
    }
    
    updateState(validation.data);
    toast({ title: "Loaded", description: "Preset loaded successfully." });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="font-mono text-xs uppercase tracking-widest bg-white hover:bg-gray-50 border-2">
          <Download className="w-3 h-3 mr-2" />
          Presets
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md bg-[#f5f5f5] font-sans">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Sound Bank</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Save Current */}
          <div className="flex gap-2 p-4 bg-white rounded-lg border shadow-sm">
            <Input 
              placeholder="New preset name..." 
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              className="font-mono text-sm bg-gray-50 border-gray-200"
            />
            <Button 
              onClick={handleSave} 
              disabled={isSaving || !newPresetName}
              size="icon"
              className="shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            </Button>
          </div>

          {/* List */}
          <ScrollArea className="h-[300px] pr-4">
            <div className="space-y-2">
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : presets?.length === 0 ? (
                <div className="text-center text-sm text-muted-foreground py-8">
                  No presets found. Create one!
                </div>
              ) : (
                presets?.map((preset) => (
                  <div 
                    key={preset.id} 
                    className="flex items-center justify-between p-3 bg-white rounded-lg border border-transparent hover:border-primary/20 hover:shadow-sm transition-all group"
                  >
                    <button 
                      className="flex-1 text-left font-mono text-sm truncate hover:text-primary transition-colors"
                      onClick={() => handleLoad(preset.settings)}
                    >
                      {preset.name}
                    </button>
                    
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(preset.createdAt!).toLocaleDateString()}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          deletePreset(preset.id);
                        }}
                        disabled={isDeleting}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
