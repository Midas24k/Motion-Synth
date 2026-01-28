import { createContext, useContext, useEffect, useRef, useState } from "react";
import * as Tone from "tone";

// Types for our Synth State
export type OscillatorType = "sine" | "square" | "sawtooth" | "triangle";

export interface SynthState {
  oscillatorType: OscillatorType;
  envelope: {
    attack: number;
    decay: number;
    sustain: number;
    release: number;
  };
  filter: {
    frequency: number;
    resonance: number;
  };
  effects: {
    delayTime: number;
    reverbDecay: number;
    distortion: number;
  };
  masterVolume: number;
}

const DEFAULT_STATE: SynthState = {
  oscillatorType: "triangle",
  envelope: { attack: 0.1, decay: 0.2, sustain: 0.5, release: 1 },
  filter: { frequency: 2000, resonance: 1 },
  effects: { delayTime: 0, reverbDecay: 0.5, distortion: 0 },
  masterVolume: -6,
};

interface AudioContextType {
  isReady: boolean;
  state: SynthState;
  initAudio: () => Promise<void>;
  updateState: (partial: Partial<SynthState> | ((prev: SynthState) => SynthState)) => void;
  triggerAttack: (note: string) => void;
  triggerRelease: (note: string) => void;
  analyser: Tone.Analyser | null;
}

const AudioContext = createContext<AudioContextType | null>(null);

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [state, setState] = useState<SynthState>(DEFAULT_STATE);
  
  // Refs for Tone.js objects to avoid re-creation
  const synth = useRef<Tone.PolySynth | null>(null);
  const filter = useRef<Tone.Filter | null>(null);
  const delay = useRef<Tone.FeedbackDelay | null>(null);
  const reverb = useRef<Tone.Reverb | null>(null);
  const distortion = useRef<Tone.Distortion | null>(null);
  const analyser = useRef<Tone.Analyser | null>(null);

  const initAudio = async () => {
    if (isReady) return;
    
    await Tone.start();
    
    // Create Nodes
    synth.current = new Tone.PolySynth(Tone.Synth).set({
      oscillator: { type: state.oscillatorType },
      envelope: state.envelope,
      volume: -5,
    });

    filter.current = new Tone.Filter(state.filter.frequency, "lowpass");
    delay.current = new Tone.FeedbackDelay("8n", 0.5); // feedback fixed for simplicity
    reverb.current = new Tone.Reverb({ decay: state.effects.reverbDecay, wet: 0.5 });
    distortion.current = new Tone.Distortion(state.effects.distortion);
    analyser.current = new Tone.Analyser("waveform", 256);
    
    // Connect Chain
    synth.current.chain(
      filter.current,
      distortion.current,
      delay.current,
      reverb.current,
      analyser.current,
      Tone.Destination
    );
    
    // Set initial values
    Tone.Destination.volume.value = state.masterVolume;
    delay.current.wet.value = state.effects.delayTime; // Using this as mix amount for simplicity
    
    setIsReady(true);
  };

  // Effect to sync React state with Tone.js
  useEffect(() => {
    if (!isReady || !synth.current) return;

    // Update Synth
    synth.current.set({
      oscillator: { type: state.oscillatorType },
      envelope: state.envelope,
    });

    // Update Effects
    if (filter.current) {
      filter.current.frequency.rampTo(state.filter.frequency, 0.1);
      filter.current.Q.value = state.filter.resonance;
    }
    if (delay.current) {
      delay.current.wet.value = Math.min(state.effects.delayTime, 1);
    }
    if (reverb.current) {
      reverb.current.decay = Math.max(0.1, state.effects.reverbDecay * 10);
    }
    if (distortion.current) {
      distortion.current.distortion = state.effects.distortion;
    }
    
    Tone.Destination.volume.rampTo(state.masterVolume, 0.1);

  }, [state, isReady]);

  const updateState = (update: Partial<SynthState> | ((prev: SynthState) => SynthState)) => {
    setState(prev => {
      const next = typeof update === 'function' ? update(prev) : { ...prev, ...update };
      return next;
    });
  };

  const triggerAttack = (note: string) => {
    if (!isReady) return;
    synth.current?.triggerAttack(note);
  };

  const triggerRelease = (note: string) => {
    if (!isReady) return;
    synth.current?.triggerRelease(note);
  };

  return (
    <AudioContext.Provider value={{ 
      isReady, 
      state, 
      initAudio, 
      updateState, 
      triggerAttack, 
      triggerRelease,
      analyser: analyser.current
    }}>
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) throw new Error("useAudio must be used within AudioProvider");
  return context;
}
