import { useAudio } from "@/hooks/use-audio";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const NOTES = [
  { note: "C4", type: "white", label: "A" },
  { note: "C#4", type: "black", label: "W" },
  { note: "D4", type: "white", label: "S" },
  { note: "D#4", type: "black", label: "E" },
  { note: "E4", type: "white", label: "D" },
  { note: "F4", type: "white", label: "F" },
  { note: "F#4", type: "black", label: "T" },
  { note: "G4", type: "white", label: "G" },
  { note: "G#4", type: "black", label: "Y" },
  { note: "A4", type: "white", label: "H" },
  { note: "A#4", type: "black", label: "U" },
  { note: "B4", type: "white", label: "J" },
  { note: "C5", type: "white", label: "K" },
];

const KEY_MAP: Record<string, string> = {
  "a": "C4", "w": "C#4",
  "s": "D4", "e": "D#4",
  "d": "E4",
  "f": "F4", "t": "F#4",
  "g": "G4", "y": "G#4",
  "h": "A4", "u": "A#4",
  "j": "B4",
  "k": "C5"
};

export function Keyboard() {
  const { triggerAttack, triggerRelease, isReady } = useAudio();
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());

  // Mouse interaction
  const handleMouseDown = (note: string) => {
    if (!isReady) return;
    triggerAttack(note);
    setActiveNotes(prev => new Set(prev).add(note));
  };

  const handleMouseUp = (note: string) => {
    if (!isReady) return;
    triggerRelease(note);
    setActiveNotes(prev => {
      const next = new Set(prev);
      next.delete(note);
      return next;
    });
  };

  // Keyboard interaction
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const note = KEY_MAP[e.key.toLowerCase()];
      if (note && !activeNotes.has(note)) {
        triggerAttack(note);
        setActiveNotes(prev => new Set(prev).add(note));
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const note = KEY_MAP[e.key.toLowerCase()];
      if (note) {
        triggerRelease(note);
        setActiveNotes(prev => {
          const next = new Set(prev);
          next.delete(note);
          return next;
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [triggerAttack, triggerRelease, activeNotes]);

  return (
    <div className="relative h-48 w-full flex items-start justify-center select-none p-4 rounded-xl bg-neutral-200 hardware-shadow">
      <div className="flex relative">
        {NOTES.map((n) => {
          const isActive = activeNotes.has(n.note);
          if (n.type === "white") {
            return (
              <button
                key={n.note}
                onMouseDown={() => handleMouseDown(n.note)}
                onMouseUp={() => handleMouseUp(n.note)}
                onMouseLeave={() => handleMouseUp(n.note)}
                className={cn(
                  "w-12 h-40 bg-white border border-gray-300 rounded-b-lg mx-[1px] relative z-0 transition-transform active:bg-gray-50",
                  "key-shadow",
                  isActive && "key-pressed bg-blue-50"
                )}
              >
                <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs font-mono text-gray-400">
                  {n.label}
                </span>
              </button>
            );
          } else {
            // Black keys are absolute positioned or rendered differently to overlap
            // Simplified here: Render normally but with negative margin to pull back
            return (
              <div key={n.note} className="w-0 relative z-10 -mx-3">
                <button
                  onMouseDown={() => handleMouseDown(n.note)}
                  onMouseUp={() => handleMouseUp(n.note)}
                  onMouseLeave={() => handleMouseUp(n.note)}
                  className={cn(
                    "absolute top-0 left-1/2 -translate-x-1/2 w-8 h-24 bg-gray-800 rounded-b-lg border-x-2 border-b-4 border-gray-900",
                    isActive && "translate-y-1 border-b-[1px] bg-black"
                  )}
                >
                  <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-mono text-gray-500">
                    {n.label}
                  </span>
                </button>
              </div>
            );
          }
        })}
      </div>
    </div>
  );
}
