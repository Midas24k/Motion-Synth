## Packages
tone | Web Audio framework for synthesis
framer-motion | Complex animations for knobs, screens, and transitions
clsx | Utility for constructing className strings conditionally
tailwind-merge | Utility for merging Tailwind classes efficiently

## Notes
Tailwind Config - extend fontFamily:
fontFamily: {
  display: ["'Space Grotesk'", "sans-serif"],
  mono: ["'Space Mono'", "monospace"],
  sans: ["'Inter'", "sans-serif"],
}

Audio Engine:
Using Tone.js. Needs user interaction to start AudioContext (browser policy).
Global store/context recommended for synth state.
