import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Loader } from '@react-three/drei';
import { Scene } from './components/Scene';
import { UI } from './components/UI';
import { useHandRecognition } from './hooks/useHandRecognition';

const App: React.FC = () => {
  const videoRef = useHandRecognition();

  return (
    <div className="w-full h-screen bg-[#050505] overflow-hidden relative selection:bg-[#FFD700] selection:text-black">
      
      {/* 3D Scene */}
      <div className="absolute inset-0 z-0">
        <Canvas shadows camera={{ position: [0, 0, 12], fov: 45 }}>
          <Suspense fallback={null}>
             <Scene />
          </Suspense>
        </Canvas>
      </div>

      {/* 2D UI Overlay */}
      <UI videoRef={videoRef} />
      
      {/* Loading Overlay */}
      <Loader 
        containerStyles={{ background: '#050505' }}
        innerStyles={{ width: '200px', background: '#333' }}
        barStyles={{ background: '#FFD700', height: '5px' }}
        dataStyles={{ color: '#FFD700', fontFamily: 'serif' }}
      />
    </div>
  );
};

export default App;
