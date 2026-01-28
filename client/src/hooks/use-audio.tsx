import { createContext, useContext, useEffect, useRef, useState } from "react";
import * as Tone from "tone";

/**
 * OscillatorType - Supported waveform types for the synth
 * @type {"sine" | "square" | "sawtooth" | "triangle"}
 */
export type OscillatorType = "sine" | "square" | "sawtooth" | "triangle";

/**
 * SynthState - Complete state representation of the synthesizer
 * Contains all parameters that can be modified via the UI
 */
export interface SynthState {
  oscillatorType: OscillatorType;
  envelope: {
    attack: number;    // Time to reach peak (0.01s - 2s)
    decay: number;     // Time from peak to sustain (0.1s - 2s)
    sustain: number;   // Held level (0 - 1)
    release: number;   // Time from note off to silence (0.1s - 5s)
  };
  filter: {
    frequency: number; // Cutoff frequency (20Hz - 10kHz)
    resonance: number; // Q factor / emphasis at cutoff (0 - 20)
  };
  effects: {
    delayTime: number;   // Delay wet amount (0 - 1)
    reverbDecay: number; // Reverb decay time (0.1s - 5s)
    distortion: number;  // Distortion amount (0 - 1)
  };
  masterVolume: number; // Master output volume (-60dB - 0dB)
}

/**
 * Default synthesizer state
 * Used when first initializing the audio context
 */
const DEFAULT_STATE: SynthState = {
  oscillatorType: "triangle",
  envelope: { attack: 0.1, decay: 0.2, sustain: 0.5, release: 1 },
  filter: { frequency: 2000, resonance: 1 },
  effects: { delayTime: 0, reverbDecay: 0.5, distortion: 0 },
  masterVolume: -6,
};

/**
 * AudioContextType - Interface for the audio context value
 * Provides synth control methods and current state
 */
interface AudioContextType {
  isReady: boolean;  // True once AudioContext initialized (browser requirement)
  state: SynthState; // Current synth state
  initAudio: () => Promise<void>;  // Initialize Tone.js and start audio
  updateState: (partial: Partial<SynthState> | ((prev: SynthState) => SynthState)) => void; // Update synth params
  triggerAttack: (note: string) => void;  // Start playing a note (e.g., "C4")
  triggerRelease: (note: string) => void; // Stop playing a note
  analyser: Tone.Analyser | null;  // Waveform analyser for visualizations
}

// Create React context for audio - allows useAudio() to access from any component
const AudioContext = createContext<AudioContextType | null>(null);

/**
 * AudioProvider - React context provider for synthesizer state and control
 * Must wrap any components that use useAudio()
 * 
 * Audio Signal Chain (Tone.js):
 * Synth → Filter → Distortion → Delay → Reverb → Analyser → Speaker
 */
export function AudioProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [state, setState] = useState<SynthState>(DEFAULT_STATE);
  
  // Refs store Tone.js objects - prevents re-creation on every render
  const synth = useRef<Tone.PolySynth | null>(null);         // Polyphonic synth (play multiple notes)
  const filter = useRef<Tone.Filter | null>(null);           // Lowpass filter
  const delay = useRef<Tone.FeedbackDelay | null>(null);     // Delay with feedback
  const reverb = useRef<Tone.Reverb | null>(null);           // Reverb effect
  const distortion = useRef<Tone.Distortion | null>(null);   // Distortion effect
  const analyser = useRef<Tone.Analyser | null>(null);       // Waveform analyser

  /**
   * Initialize the Web Audio API and Tone.js
   * Called once when user clicks "POWER ON" button
   * Note: Browser requires user interaction to start AudioContext (security policy)
   */
  const initAudio = async () => {
    if (isReady) return; // Prevent duplicate initialization
    
    // Start Tone.js (must be user-triggered for browser security)
    await Tone.start();
    
    // Create and configure PolySynth (can play multiple notes simultaneously)
    synth.current = new Tone.PolySynth(Tone.Synth).set({
      oscillator: { type: state.oscillatorType },
      envelope: state.envelope,
      volume: -5, // Slightly reduce to prevent clipping
    });

    // Create audio effect nodes
    filter.current = new Tone.Filter(state.filter.frequency, "lowpass");
    delay.current = new Tone.FeedbackDelay("8n", 0.5); // 8th note timing, fixed feedback
    reverb.current = new Tone.Reverb({ decay: state.effects.reverbDecay, wet: 0.5 });
    distortion.current = new Tone.Distortion(state.effects.distortion);
    analyser.current = new Tone.Analyser("waveform", 256); // 256-point waveform data
    
    // Connect audio chain: synth → effects → speaker
    synth.current.chain(
      filter.current,
      distortion.current,
      delay.current,
      reverb.current,
      analyser.current,
      Tone.Destination // Speaker output
    );
    
    // Set initial master volume
    Tone.Destination.volume.value = state.masterVolume;
    delay.current.wet.value = state.effects.delayTime;
    
    setIsReady(true);
  };

  // Effect hook: Syncs React state changes to Tone.js audio parameters in real-time
  // Triggered whenever state or isReady changes
  // Uses rampTo() for smooth parameter transitions (0.1s) instead of instant jumps
  useEffect(() => {
    if (!isReady || !synth.current) return;

    // Update synth oscillator and ADSR envelope parameters
    synth.current.set({
      oscillator: { type: state.oscillatorType },
      envelope: state.envelope,
    });

    // Update filter parameters - ramp frequency change for smooth transitions
    if (filter.current) {
      filter.current.frequency.rampTo(state.filter.frequency, 0.1);
      filter.current.Q.value = state.filter.resonance;
    }
    
    // Update effect parameters
    if (delay.current) {
      delay.current.wet.value = Math.min(state.effects.delayTime, 1); // Clamp to 0-1
    }
    if (reverb.current) {
      reverb.current.decay = Math.max(0.1, state.effects.reverbDecay * 10); // Scale for Tone.js
    }
    if (distortion.current) {
      distortion.current.distortion = state.effects.distortion;
    }
    
    // Update master volume with smooth ramping
    Tone.Destination.volume.rampTo(state.masterVolume, 0.1);

  }, [state, isReady]);

  /**
   * Update synth state (can be called with partial updates or updater function)
   * Examples:
   *   updateState({ masterVolume: -12 })
   *   updateState(prev => ({ ...prev, envelope: { ...prev.envelope, attack: 0.2 } }))
   */
  const updateState = (update: Partial<SynthState> | ((prev: SynthState) => SynthState)) => {
    setState(prev => {
      const next = typeof update === 'function' ? update(prev) : { ...prev, ...update };
      return next;
    });
  };

  /**
   * Start playing a note (e.g., "C4", "D#5")
   * Part of ADSR envelope - begins attack phase
   */
  const triggerAttack = (note: string) => {
    if (!isReady) return;
    synth.current?.triggerAttack(note);
  };

  /**
   * Stop playing a note - begins release phase
   * Sound will fade out based on release time
   */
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

/**
 * useAudio - React hook to access synth state and controls
 * Must be used within AudioProvider
 * Throws error if used outside provider
 */
export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) throw new Error("useAudio must be used within AudioProvider");
  return context;
}
