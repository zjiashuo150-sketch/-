import React, { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useStore } from '../store';
import { AppMode } from '../types';

const COUNT = 1200;
const DUMMY = new THREE.Object3D();
const GOLD_COLOR = new THREE.Color('#FFD700');
const RED_COLOR = new THREE.Color('#8B0000');
const GREEN_COLOR = new THREE.Color('#2F4F2F');

export const TreeParticles: React.FC = () => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const { mode } = useStore();

  // Generate Particle Data
  const particles = useMemo(() => {
    const data = [];
    for (let i = 0; i < COUNT; i++) {
      // TREE FORM (Cone)
      const yNorm = i / COUNT; 
      const y = (yNorm * 10) - 5; 
      
      const maxRadius = 3.5;
      const radius = (1 - yNorm) * maxRadius;
      
      const theta = i * 2.39996; 
      
      const rNoise = (Math.random() - 0.5) * 0.5;
      
      const x = Math.cos(theta) * (radius + rNoise);
      const z = Math.sin(theta) * (radius + rNoise);

      // SCATTER FORM (Sphere cloud)
      const sx = (Math.random() - 0.5) * 15;
      const sy = (Math.random() - 0.5) * 15;
      const sz = (Math.random() - 0.5) * 15;

      // Color & Scale
      const rand = Math.random();
      let color = GREEN_COLOR;
      let scale = Math.random() * 0.15 + 0.05;

      if (rand > 0.8) {
        color = GOLD_COLOR;
        scale = 0.25;
      } else if (rand > 0.6) {
        color = RED_COLOR;
        scale = 0.22;
      }

      data.push({
        treePos: new THREE.Vector3(x, y, z),
        scatterPos: new THREE.Vector3(sx, sy, sz),
        color,
        scale,
        rotation: new THREE.Euler(Math.random()*Math.PI, Math.random()*Math.PI, 0)
      });
    }
    return data;
  }, []);

  // Initialize Colors
  useEffect(() => {
    if (meshRef.current) {
      particles.forEach((p, i) => {
        meshRef.current!.setColorAt(i, p.color);
      });
      meshRef.current.instanceColor!.needsUpdate = true;
    }
  }, [particles]);

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    const step = 4 * delta; 

    particles.forEach((particle, i) => {
      let target = particle.treePos;
      
      if (mode === AppMode.SCATTER) {
        target = particle.scatterPos;
      } else if (mode === AppMode.FOCUS) {
        // In FOCUS mode, push particles WAY back so they don't block the photo at (0,0,0)
        // We multiply scatterPos by 3 to create a large void in the center
        target = particle.scatterPos.clone().multiplyScalar(3);
      }

      // Read current instance matrix
      meshRef.current!.getMatrixAt(i, DUMMY.matrix);
      DUMMY.matrix.decompose(DUMMY.position, DUMMY.quaternion, DUMMY.scale);

      // Lerp Position
      DUMMY.position.lerp(target, step);

      // Animation logic
      DUMMY.rotation.x += delta * 0.2;
      DUMMY.rotation.y += delta * 0.5;

      // Scale pulse
      const pulse = Math.sin(state.clock.elapsedTime * 2 + i) * 0.05 + 1;
      let currentScale = particle.scale * pulse;

      // If in FOCUS mode, shrink particles slightly too, to be less distracting
      if (mode === AppMode.FOCUS) currentScale *= 0.5;

      DUMMY.scale.set(currentScale, currentScale, currentScale);
      
      DUMMY.updateMatrix();
      meshRef.current!.setMatrixAt(i, DUMMY.matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]} castShadow receiveShadow>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial 
        roughness={0.2} 
        metalness={0.8} 
        emissive="#111"
        emissiveIntensity={0.2}
      />
    </instancedMesh>
  );
};