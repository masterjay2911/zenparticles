import React from 'react';
import { Heart, Flower, Globe, Gem, CloudLightning, Sun } from 'lucide-react';
import { ControlsProps, ShapeType } from '../types';

const shapes: { name: ShapeType; icon: React.FC<any> }[] = [
  { name: 'heart', icon: Heart },
  { name: 'flower', icon: Flower },
  { name: 'saturn', icon: Globe },
  { name: 'buddha', icon: Gem },
  { name: 'fireworks', icon: CloudLightning },
  { name: 'sphere', icon: Sun },
];

const colors = ['#ff0055', '#00ffaa', '#aaccff', '#ffff00', '#ffaa00', '#ff00ff'];

const Controls: React.FC<ControlsProps> = ({ setShape, setColor, handTension, currentShape }) => {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
      <div className="p-4 bg-black/20 backdrop-blur-md rounded-2xl shadow-lg border border-white/10">
        {/* Shape Selector */}
        <div className="flex items-center justify-center gap-4 mb-4">
          {shapes.map(({ name, icon: Icon }) => (
            <button
              key={name}
              onClick={() => setShape(name)}
              className={`w-14 h-14 flex items-center justify-center rounded-full transition-all duration-300
                ${currentShape === name
                  ? 'bg-white/90 text-black scale-110 shadow-lg ring-2 ring-white animate-pulse'
                  : 'bg-white/20 text-white hover:bg-white/30'
                }`}
            >
              <Icon size={28} />
            </button>
          ))}
        </div>

        {/* Color Picker */}
        <div className="flex items-center justify-center gap-3 mb-4">
          {colors.map((color) => (
            <button
              key={color}
              onClick={() => setColor(color)}
              className="w-8 h-8 rounded-full transition-transform hover:scale-110"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
        
        {/* Tension Bar */}
        <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
            <div 
                className="h-full bg-gradient-to-r from-cyan-400 to-purple-500 transition-all duration-100"
                style={{ width: `${handTension * 100}%`}}
            />
        </div>

      </div>
    </div>
  );
};

export default Controls;
