import React, { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { HandData, ShapeType } from './types';
import ParticleSystem from './components/ParticleSystem';
import HandTracker from './components/HandTracker';
import Controls from './components/Controls';

function App() {
  const [handData, setHandData] = useState<HandData>({ tension: 0, clap: false });
  const [shape, setShape] = useState<ShapeType>('sphere');
  const [color, setColor] = useState<string>('#00ffaa');

  const handleHandData = (data: HandData) => {
    // Make clap a transient event
    if (data.clap) {
        setHandData(data);
        // Reset clap after a short duration to not trigger explosion continuously
        setTimeout(() => setHandData(prev => ({...prev, clap: false})), 100);
    } else {
        setHandData(data);
    }
  };

  return (
    <main className="relative w-screen h-screen bg-black">
      <div className="absolute top-8 left-1/2 -translate-x-1/2 text-center z-10">
          <h1 className="text-5xl font-thin text-white tracking-widest">ZEN PARTICLES</h1>
          <p className="text-white/50 mt-2">Open hand to expand</p>
      </div>

      <Canvas camera={{ position: [0, 0, 8], fov: 50 }}>
        <color attach="background" args={['#050505']} />
        <Suspense fallback={null}>
          <ParticleSystem handData={handData} shape={shape} color={color} />
        </Suspense>
      </Canvas>
      
      <HandTracker onHandData={handleHandData} />
      
      <Controls 
        setShape={setShape} 
        setColor={setColor} 
        handTension={handData.tension}
        currentShape={shape}
      />
    </main>
  );
}

export default App;