import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

interface KnobProps {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  label?: string;
  color?: string;
  size?: number;
}

export function Knob({ 
  value, 
  min, 
  max, 
  onChange, 
  label, 
  color = "var(--primary)",
  size = 64 
}: KnobProps) {
  const [isDragging, setIsDragging] = useState(false);
  const startY = useRef<number>(0);
  const startValue = useRef<number>(0);

  // Normalize value to 0-1 range for rotation
  const normalizedValue = (value - min) / (max - min);
  const rotation = -135 + (normalizedValue * 270); // -135deg to +135deg

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      e.preventDefault();
      
      const deltaY = startY.current - e.clientY;
      // Sensitivity: 200px drag for full range
      const deltaValue = (deltaY / 200) * (max - min);
      
      let newValue = startValue.current + deltaValue;
      newValue = Math.max(min, Math.min(max, newValue));
      
      onChange(newValue);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      document.body.style.cursor = 'default';
    };

    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, min, max, onChange]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    startY.current = e.clientY;
    startValue.current = value;
    document.body.style.cursor = 'ns-resize';
  };

  return (
    <div className="flex flex-col items-center gap-2 select-none group">
      <div 
        className="relative cursor-ns-resize touch-none"
        style={{ width: size, height: size }}
        onMouseDown={handleMouseDown}
      >
        {/* Shadow/Base */}
        <div className="absolute inset-0 rounded-full bg-black/10 translate-y-1" />
        
        {/* Knob Body */}
        <motion.div 
          className="absolute inset-0 rounded-full bg-[#f0f0f0] border border-black/10 shadow-sm flex items-center justify-center"
          animate={{ rotate: rotation }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          {/* Indicator Dot */}
          <div 
            className="w-2 h-2 rounded-full absolute top-2 shadow-sm"
            style={{ backgroundColor: color }}
          />
          
          {/* Inner Decorative Circle */}
          <div className="w-1/2 h-1/2 rounded-full border border-black/5" />
        </motion.div>
      </div>

      {label && (
        <div className="text-[10px] font-mono font-bold tracking-widest text-muted-foreground uppercase text-center">
          {label}
        </div>
      )}
      
      {/* Tooltip Value (visible on drag/hover) */}
      <div className={`
        text-xs font-mono absolute -top-6 bg-foreground text-background px-2 py-0.5 rounded transition-opacity pointer-events-none
        ${isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}
      `}>
        {value.toFixed(2)}
      </div>
    </div>
  );
}
