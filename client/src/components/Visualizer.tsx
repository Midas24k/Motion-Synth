import { useEffect, useRef } from "react";
import * as Tone from "tone";

interface VisualizerProps {
  analyser: Tone.Analyser | null;
  isActive: boolean;
  color?: string;
}

export function Visualizer({ analyser, isActive, color = "#22c55e" }: VisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();

  useEffect(() => {
    if (!isActive || !analyser || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Handle high-DPI displays
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const draw = () => {
      const width = rect.width;
      const height = rect.height;
      const values = analyser.getValue();
      
      ctx.clearRect(0, 0, width, height);
      
      // Draw grid/background lines for retro feel
      ctx.strokeStyle = "rgba(0,0,0,0.05)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      if (values instanceof Float32Array) {
        ctx.beginPath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = color;
        ctx.lineJoin = "round";
        
        const sliceWidth = width / values.length;
        let x = 0;

        for (let i = 0; i < values.length; i++) {
          const v = values[i] as number; // -1 to 1
          // Scale to canvas height, centered
          const y = (v * height / 3) + (height / 2);

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }

          x += sliceWidth;
        }

        ctx.stroke();
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [analyser, isActive, color]);

  return (
    <div className="relative w-full h-full rounded-sm overflow-hidden bg-[#e8e8e8] border border-black/10 shadow-inner screen-glow">
      <div className="absolute inset-0 pointer-events-none crt-lines z-10 opacity-30" />
      <canvas 
        ref={canvasRef} 
        className="w-full h-full block"
      />
    </div>
  );
}
