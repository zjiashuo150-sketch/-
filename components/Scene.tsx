import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { Environment, Stars, Sparkles, OrbitControls } from '@react-three/drei';
import { TreeParticles } from './TreeParticles';
import { PhotoCloud } from './PhotoCloud';
import { useStore } from '../store';
import { AppMode } from '../types';
import * as THREE from 'three';

const CameraRig = () => {
  const { mode } = useStore();
  
  useFrame((state) => {
    // Only enforce distance in FOCUS mode to ensure the photo fills the screen properly.
    // In TREE or SCATTER mode, we let OrbitControls handle the distance (Zoom),
    // allowing the user to scroll in and out freely.
    
    if (mode === AppMode.FOCUS) {
        const currentPos = state.camera.position;
        const targetDist = 12; // Fixed distance for perfect framing
        
        // Smoothly pull camera to the focus distance
        const currentDist = currentPos.length();
        // If we are very far or close, lerp to target
        if (Math.abs(currentDist - targetDist) > 0.1) {
             const newDist = THREE.MathUtils.lerp(currentDist, targetDist, 0.1);
             currentPos.setLength(newDist);
        }
    }
  });
  return null;
};

// RotatorGroup now forwards its ref or we handle it in Scene
const RotatorGroup = React.forwardRef<THREE.Group, { children: React.ReactNode }>(({ children }, ref) => {
    const localRef = useRef<THREE.Group>(null);
    const groupRef = (ref as React.RefObject<THREE.Group>) || localRef;

    const { handRotation, mode } = useStore();

    useFrame((state) => {
        if (!groupRef.current) return;
        
        // Hand gesture applies rotation
        // Fix: Reduce X rotation significantly to prevent "crooked" tree. 
        // Only allow slight tilt (0.1 multiplier) instead of 0.5.
        const targetRotX = handRotation.x * 0.1; 
        const targetRotY = handRotation.y * 1.5;

        if (mode === AppMode.FOCUS) {
            // CRITICAL FIX: When focusing, reset the GROUP rotation to 0,0,0.
            // This ensures the World Space aligns with the Camera Space, 
            // so when the Photo calculates "LookAt(Camera)", it isn't fighting a rotated parent container.
            groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, 0, 0.1);
            groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, 0, 0.1);
            groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, 0, 0.1);
        } else {
            // Normal operation
            groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, 0.1);
            groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, 0.1);
        }
        
        // In Tree mode, add a slow auto-spin if hand is idle
        if (mode === AppMode.TREE && Math.abs(handRotation.x) < 0.1 && Math.abs(handRotation.y) < 0.1) {
             groupRef.current.rotation.y += 0.002;
        }
    });

    return <group ref={groupRef}>{children}</group>;
});

export const Scene: React.FC = () => {
  const { mode } = useStore();
  const groupRef = useRef<THREE.Group>(null);

  return (
    <>
      <CameraRig />
      
      {/* Mouse Controls */}
      <OrbitControls 
        enablePan={false} 
        enableZoom={true} 
        minDistance={2} // Allow closer zoom
        maxDistance={60} // Allow further zoom
        enableDamping={true}
        dampingFactor={0.05}
      />
      
      {/* Lighting */}
      <ambientLight intensity={0.2} />
      <pointLight position={[10, 10, 10]} intensity={1} color="#FFD700" />
      <pointLight position={[-10, -5, -10]} intensity={0.5} color="#ff0000" />
      <spotLight position={[0, 15, 0]} angle={0.3} penumbra={1} intensity={2} castShadow />

      {/* Environment */}
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      <Sparkles count={200} scale={12} size={2} speed={0.4} opacity={0.5} color="#FFD700" />
      <Environment preset="night" />

      {/* Content Group controlled by Hand */}
      <RotatorGroup ref={groupRef}>
          <TreeParticles />
          <PhotoCloud groupRef={groupRef} />
          
          {/* Star on top */}
          <mesh position={[0, 5.2, 0]}>
            <octahedronGeometry args={[0.4, 0]} />
            <meshStandardMaterial emissive="#FFD700" emissiveIntensity={3} color="#FFD700" toneMapped={false} />
          </mesh>
      </RotatorGroup>

      {/* Post Processing */}
      <EffectComposer disableNormalPass>
        <Bloom luminanceThreshold={0.5} mipmapBlur intensity={1.5} radius={0.4} />
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
      </EffectComposer>
    </>
  );
};