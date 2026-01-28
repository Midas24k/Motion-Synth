import { useState } from "react";
import { AudioProvider, useAudio, type OscillatorType } from "@/hooks/use-audio";
import { Knob } from "@/components/Knob";
import { Keyboard } from "@/components/Keyboard";
import { Visualizer } from "@/components/Visualizer";
import { PresetManager } from "@/components/PresetManager";
import { Button } from "@/components/ui/button";
import { Power, Activity, Sliders, Music, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

function SynthUI() {
  const { isReady, initAudio, state, updateState, analyser } = useAudio();
  const [activeTab, setActiveTab] = useState<'envelope' | 'effects' | 'filter'>('envelope');

  if (!isReady) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#e0e0e0]">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center space-y-6"
        >
          <div className="w-24 h-24 bg-neutral-900 rounded-full mx-auto flex items-center justify-center shadow-2xl border-4 border-neutral-800">
            <Power className="w-10 h-10 text-neutral-600" />
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-neutral-800">OP-WEB</h1>
          <p className="font-mono text-neutral-500">Click to Initialize Audio Engine</p>
          <Button 
            size="lg" 
            onClick={initAudio}
            className="rounded-full px-8 py-6 text-lg font-bold bg-primary hover:bg-primary/90 shadow-xl shadow-primary/20 transition-transform active:scale-95"
          >
            POWER ON
          </Button>
        </motion.div>
      </div>
    );
  }

  // --- Parameter Mappings based on Active Tab ---
  // We map the 4 main knobs (Blue, Green, White, Orange) to different params based on context
  
  const renderKnobs = () => {
    switch (activeTab) {
      case 'envelope':
        return (
          <>
            <Knob 
              label="ATTACK" color="var(--primary)"
              value={state.envelope.attack} min={0.01} max={2}
              onChange={(v) => updateState(s => ({...s, envelope: {...s.envelope, attack: v}}))}
            />
            <Knob 
              label="DECAY" color="var(--secondary)"
              value={state.envelope.decay} min={0.1} max={2}
              onChange={(v) => updateState(s => ({...s, envelope: {...s.envelope, decay: v}}))}
            />
            <Knob 
              label="SUSTAIN" color="#ffffff"
              value={state.envelope.sustain} min={0} max={1}
              onChange={(v) => updateState(s => ({...s, envelope: {...s.envelope, sustain: v}}))}
            />
            <Knob 
              label="RELEASE" color="var(--accent)"
              value={state.envelope.release} min={0.1} max={5}
              onChange={(v) => updateState(s => ({...s, envelope: {...s.envelope, release: v}}))}
            />
          </>
        );
      case 'filter':
        return (
          <>
             <Knob 
              label="CUTOFF" color="var(--primary)"
              value={state.filter.frequency} min={20} max={10000}
              onChange={(v) => updateState(s => ({...s, filter: {...s.filter, frequency: v}}))}
            />
            <Knob 
              label="RES" color="var(--secondary)"
              value={state.filter.resonance} min={0} max={20}
              onChange={(v) => updateState(s => ({...s, filter: {...s.filter, resonance: v}}))}
            />
             {/* Empty knobs for visual balance or future features */}
            <Knob label="-" color="#ffffff" value={0} min={0} max={1} onChange={()=>{}} />
            <Knob label="-" color="var(--accent)" value={0} min={0} max={1} onChange={()=>{}} />
          </>
        );
      case 'effects':
        return (
          <>
            <Knob 
              label="DELAY" color="var(--primary)"
              value={state.effects.delayTime} min={0} max={1}
              onChange={(v) => updateState(s => ({...s, effects: {...s.effects, delayTime: v}}))}
            />
            <Knob 
              label="REVERB" color="var(--secondary)"
              value={state.effects.reverbDecay} min={0.1} max={5}
              onChange={(v) => updateState(s => ({...s, effects: {...s.effects, reverbDecay: v}}))}
            />
            <Knob 
              label="DISTORT" color="var(--accent)"
              value={state.effects.distortion} min={0} max={1}
              onChange={(v) => updateState(s => ({...s, effects: {...s.effects, distortion: v}}))}
            />
             <Knob label="-" color="#ffffff" value={0} min={0} max={1} onChange={()=>{}} />
          </>
        );
    }
  };

  const oscTypes: OscillatorType[] = ["sine", "square", "sawtooth", "triangle"];

  return (
    <div className="min-h-screen bg-[#e0e0e0] flex flex-col p-4 md:p-8">
      {/* Main Hardware Container */}
      <main className="max-w-5xl mx-auto w-full bg-[#f2f2f2] rounded-3xl hardware-shadow p-6 md:p-10 flex flex-col gap-8 relative overflow-hidden">
        
        {/* Top Bar: Volume & Preset */}
        <div className="flex justify-between items-center z-10">
          <div className="flex items-center gap-4">
            <Knob 
              size={40} 
              color="#333" 
              label="VOL" 
              value={state.masterVolume} 
              min={-60} max={0} 
              onChange={(v) => updateState({ masterVolume: v })} 
            />
            <div className="h-8 w-[1px] bg-neutral-300" />
            <div className="flex gap-2">
              {oscTypes.map(type => (
                <button
                  key={type}
                  onClick={() => updateState({ oscillatorType: type })}
                  className={cn(
                    "px-3 py-1 rounded text-xs font-mono uppercase border transition-all",
                    state.oscillatorType === type 
                      ? "bg-neutral-800 text-white border-neutral-800" 
                      : "bg-white text-neutral-500 border-neutral-300 hover:border-neutral-400"
                  )}
                >
                  {type.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>
          <PresetManager />
        </div>

        {/* Screen Area */}
        <div className="bg-neutral-900 rounded-lg p-1 shadow-inner overflow-hidden aspect-[2/1] md:aspect-[3/1] lg:aspect-[4/1] relative">
          {/* Glass Reflection */}
          <div className="absolute inset-0 bg-gradient-to-tr from-white/5 to-transparent pointer-events-none z-20" />
          
          <div className="w-full h-full bg-[#1a1a1a] relative flex">
            {/* Sidebar Visualizer (Always Visible) */}
            <div className="w-1/3 border-r border-white/10 p-4 flex flex-col justify-between">
               <div className="space-y-1">
                 <h2 className="text-white font-mono text-xs uppercase opacity-50">Master</h2>
                 <div className="text-primary font-display text-2xl font-bold tracking-tighter">
                   {state.masterVolume.toFixed(0)} dB
                 </div>
               </div>
               
               <div className="h-24 w-full">
                 <Visualizer analyser={analyser} isActive={true} color="var(--primary)" />
               </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 p-6 relative">
              <AnimatePresence mode="wait">
                <motion.div 
                  key={activeTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="h-full flex flex-col justify-center items-center gap-4 text-center"
                >
                   {activeTab === 'envelope' && (
                     <>
                       <Activity className="w-12 h-12 text-primary mb-2" />
                       <h3 className="text-white font-display text-3xl">ENVELOPE</h3>
                       <p className="text-neutral-400 font-mono text-xs max-w-xs">
                         Shape the amplitude of the sound over time.
                       </p>
                     </>
                   )}
                   {activeTab === 'filter' && (
                     <>
                       <Sliders className="w-12 h-12 text-secondary mb-2" />
                       <h3 className="text-white font-display text-3xl">FILTER</h3>
                       <p className="text-neutral-400 font-mono text-xs max-w-xs">
                         Cut frequencies to sculpt the timbre.
                       </p>
                     </>
                   )}
                   {activeTab === 'effects' && (
                     <>
                       <Music className="w-12 h-12 text-accent mb-2" />
                       <h3 className="text-white font-display text-3xl">EFFECTS</h3>
                       <p className="text-neutral-400 font-mono text-xs max-w-xs">
                         Add space, depth and grit.
                       </p>
                     </>
                   )}
                </motion.div>
              </AnimatePresence>
              
              {/* Tab Indicators */}
              <div className="absolute bottom-4 right-4 flex gap-2">
                 <div className={cn("w-2 h-2 rounded-full", activeTab === 'envelope' ? "bg-white" : "bg-white/20")} />
                 <div className={cn("w-2 h-2 rounded-full", activeTab === 'filter' ? "bg-white" : "bg-white/20")} />
                 <div className={cn("w-2 h-2 rounded-full", activeTab === 'effects' ? "bg-white" : "bg-white/20")} />
              </div>
            </div>
          </div>
        </div>

        {/* Controls Section */}
        <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-8">
          
          {/* Mode Selectors (Left Side) */}
          <div className="flex md:flex-col gap-4 justify-center">
            <Button
              variant={activeTab === 'envelope' ? "default" : "outline"}
              onClick={() => setActiveTab('envelope')}
              className={cn(
                "w-12 h-12 rounded-full p-0 shadow-sm border-2", 
                activeTab === 'envelope' ? "bg-primary border-primary" : "border-neutral-300 bg-white"
              )}
            >
              <Activity className="w-5 h-5" />
            </Button>
            <Button
              variant={activeTab === 'filter' ? "default" : "outline"}
              onClick={() => setActiveTab('filter')}
              className={cn(
                "w-12 h-12 rounded-full p-0 shadow-sm border-2", 
                activeTab === 'filter' ? "bg-secondary border-secondary" : "border-neutral-300 bg-white"
              )}
            >
              <Settings2 className="w-5 h-5" />
            </Button>
            <Button
              variant={activeTab === 'effects' ? "default" : "outline"}
              onClick={() => setActiveTab('effects')}
              className={cn(
                "w-12 h-12 rounded-full p-0 shadow-sm border-2", 
                activeTab === 'effects' ? "bg-accent border-accent" : "border-neutral-300 bg-white"
              )}
            >
              <Music className="w-5 h-5" />
            </Button>
          </div>

          {/* Encoder Knobs */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-neutral-200 flex justify-around items-center gap-4 flex-wrap">
            {renderKnobs()}
          </div>
        </div>

        {/* Keyboard */}
        <div className="mt-4">
          <Keyboard />
          <div className="text-center mt-4 font-mono text-xs text-neutral-400">
            Use keyboard keys (A-K) to play
          </div>
        </div>

      </main>
      
      <footer className="mt-8 text-center font-mono text-xs text-neutral-400">
        OP-WEB SYNTHESIZER • BUILT WITH TONE.JS
      </footer>
    </div>
  );
}

export default function Home() {
  return (
    <AudioProvider>
      <SynthUI />
    </AudioProvider>
  );
}
