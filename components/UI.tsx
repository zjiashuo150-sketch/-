import React, { useRef } from 'react';
import { useStore } from '../store';
import { AppMode, HandGesture } from '../types';

export const UI: React.FC<{ videoRef: React.RefObject<HTMLVideoElement> }> = ({ videoRef }) => {
  const { gesture, mode, addPhoto, setMode } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
        Array.from(e.target.files).forEach((file) => {
            const url = URL.createObjectURL(file as File);
            addPhoto(url);
        });
    }
  };

  const getGestureText = () => {
    switch (gesture) {
        case HandGesture.FIST: return "Fist Detected: Closing Tree";
        case HandGesture.OPEN_PALM: return "Open Hand: Scattering";
        case HandGesture.PINCH: return "Pinch: Selecting Photo";
        default: return "Show Hand to Control";
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 z-10">
      
      {/* Header */}
      <div className="text-center">
        <h1 className="font-serif text-5xl md:text-7xl text-transparent bg-clip-text bg-gradient-to-b from-[#FFD700] to-[#B8860B] drop-shadow-lg tracking-wider" style={{ fontFamily: '"Cinzel", serif' }}>
          MERRY CHRISTMAS
        </h1>
        <p className="text-gray-400 mt-2 font-light tracking-widest text-sm uppercase">
          Interactive Gesture Experience
        </p>
      </div>

      {/* Manual Controls (Mouse Support) */}
      <div className="absolute top-1/2 left-4 transform -translate-y-1/2 pointer-events-auto flex flex-col gap-4">
        <button 
            onClick={() => setMode(AppMode.TREE)}
            className={`w-12 h-12 rounded-full border border-[#FFD700] flex items-center justify-center transition-all ${mode === AppMode.TREE ? 'bg-[#FFD700] text-black' : 'bg-black/50 text-[#FFD700] hover:bg-[#FFD700]/20'}`}
            title="Tree Mode"
        >
            🎄
        </button>
        <button 
            onClick={() => setMode(AppMode.SCATTER)}
            className={`w-12 h-12 rounded-full border border-[#FFD700] flex items-center justify-center transition-all ${mode === AppMode.SCATTER ? 'bg-[#FFD700] text-black' : 'bg-black/50 text-[#FFD700] hover:bg-[#FFD700]/20'}`}
            title="Scatter Mode"
        >
            ✨
        </button>
        <button 
            onClick={() => setMode(AppMode.FOCUS)}
            className={`w-12 h-12 rounded-full border border-[#FFD700] flex items-center justify-center transition-all ${mode === AppMode.FOCUS ? 'bg-[#FFD700] text-black' : 'bg-black/50 text-[#FFD700] hover:bg-[#FFD700]/20'}`}
            title="Focus Mode"
        >
            🖼️
        </button>
      </div>

      {/* Status & Controls */}
      <div className="flex justify-between items-end w-full">
        
        {/* Webcam Feed Preview */}
        <div className="relative group pointer-events-auto">
            <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                className="w-32 h-24 object-cover rounded-lg border-2 border-[#FFD700]/30 opacity-50 group-hover:opacity-100 transition-opacity"
            />
            <div className="absolute top-2 left-2 bg-black/60 px-2 py-1 rounded text-xs text-[#FFD700]">
                {getGestureText()}
            </div>
        </div>

        {/* Instructions */}
        <div className="text-center space-y-2 opacity-80 text-sm md:text-base font-serif text-[#F0F0F0]">
            <div className={`transition-colors ${gesture === HandGesture.FIST ? 'text-[#FFD700]' : ''}`}>
                ✊ <b>Fist:</b> Assemble Tree
            </div>
            <div className={`transition-colors ${gesture === HandGesture.OPEN_PALM ? 'text-[#FFD700]' : ''}`}>
                🖐 <b>Open:</b> Explode / Rotate
            </div>
            <div className={`transition-colors ${gesture === HandGesture.PINCH ? 'text-[#FFD700]' : ''}`}>
                👌 <b>Pinch:</b> Focus Memory
            </div>
        </div>

        {/* Controls */}
        <div className="pointer-events-auto flex flex-col gap-2">
             <button 
                onClick={() => fileInputRef.current?.click()}
                className="bg-gradient-to-r from-[#8B0000] to-[#500000] border border-[#FFD700] text-[#FFD700] px-6 py-2 rounded-full uppercase tracking-widest text-xs hover:scale-105 transition-transform shadow-[0_0_15px_rgba(255,215,0,0.3)] font-bold"
             >
                Add Photos
             </button>
             <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                multiple
                onChange={handleUpload}
             />
             <div className="text-right text-xs text-gray-500 mt-2">
                Mouse Control: Rotate/Zoom
             </div>
        </div>
      </div>
    </div>
  );
};