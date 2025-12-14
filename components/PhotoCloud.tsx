import React, { useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { TextureLoader, Vector3, Quaternion } from 'three';
import { useStore } from '../store';
import { AppMode } from '../types';
import * as THREE from 'three';

interface PhotoProps {
  url: string;
  index: number;
  total: number;
}

const PhotoFrame: React.FC<PhotoProps> = ({ url, index, total }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const texture = useLoader(TextureLoader, url);
  const { mode, focusedPhotoIndex, hoveredPhotoIndex } = useStore();
  
  // -- Tree Position Calculation --
  const yNorm = (index / (total || 1));
  const treeY = (yNorm * 11) - 5.5; 
  const coneProgress = 1 - yNorm; 
  const treeRadius = (coneProgress * 3.5) + 0.5; 
  const treeTheta = index * (Math.PI * 2 / Math.max(3, Math.min(total, 5))); 
  
  const treePos = new Vector3(
    Math.cos(treeTheta) * treeRadius,
    treeY,
    Math.sin(treeTheta) * treeRadius
  );

  // -- Scatter Position --
  const seed = index * 133.7;
  const scatterPos = new Vector3(
    (Math.sin(seed) - 0.5) * 25,
    (Math.cos(seed * 0.5) - 0.5) * 25,
    (Math.sin(seed * 0.3) - 0.5) * 25
  );

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const isFocused = mode === AppMode.FOCUS && focusedPhotoIndex === index;
    const step = delta * 5; 

    let targetPos = treePos;
    let targetScale = 1.0; 
    let targetQuaternion = new Quaternion();

    if (mode === AppMode.TREE) {
        targetPos = treePos;
        targetScale = (hoveredPhotoIndex === index) ? 1.4 : 1.0; 
        
        // Face outwards from center axis (0,y,0)
        const lookAtTarget = new Vector3(treePos.x * 2, treePos.y, treePos.z * 2);
        
        const dummy = new THREE.Object3D();
        dummy.position.copy(meshRef.current.position);
        dummy.lookAt(lookAtTarget);
        targetQuaternion = dummy.quaternion;

    } else if (mode === AppMode.SCATTER) {
        targetPos = scatterPos;
        targetScale = 1.0;
        meshRef.current.rotation.x += delta * 0.2;
        meshRef.current.rotation.y += delta * 0.1;
        
    } else if (mode === AppMode.FOCUS) {
        if (isFocused) {
            // FOCUS MODE:
            // 1. Center of the universe (0,0,0)
            targetPos = new Vector3(0, 0, 0); 
            targetScale = 4.5; 

            // 2. Orientation: Perfect alignment with Camera.
            // Since the Parent Group is being reset to (0,0,0) rotation in Scene.tsx,
            // we can simply copy the Camera's quaternion. 
            // However, Camera looks down -Z (mostly), so copying camera rotation makes the object 
            // share the same orientation. Since a plane faces +Z by default, 
            // we need it to look AT the camera.
            
            const dummy = new THREE.Object3D();
            dummy.position.set(0,0,0);
            dummy.lookAt(state.camera.position); // Look at camera
            targetQuaternion = dummy.quaternion;

        } else {
            // Move others away
            targetPos = scatterPos.clone().multiplyScalar(3); 
            targetScale = 0;
        }
    }

    // --- Apply Transforms ---
    meshRef.current.position.lerp(targetPos, step);
    
    const currentScale = meshRef.current.scale.x;
    const nextScale = THREE.MathUtils.lerp(currentScale, targetScale, step);
    meshRef.current.scale.set(nextScale, nextScale, nextScale);

    if (mode !== AppMode.SCATTER) {
        meshRef.current.quaternion.slerp(targetQuaternion, step);
    }
  });

  return (
    <mesh ref={meshRef}>
      <boxGeometry args={[1, 1, 0.05]} />
      <meshStandardMaterial map={texture} roughness={0.4} metalness={0.1} />
      <mesh position={[0, 0, -0.03]}>
         <boxGeometry args={[1.05, 1.05, 0.04]} />
         <meshStandardMaterial color="#FFD700" metalness={0.9} roughness={0.1} />
      </mesh>
    </mesh>
  );
};

export const PhotoCloud: React.FC<{ groupRef: React.RefObject<THREE.Group> }> = ({ groupRef }) => {
  const { photos, setHoveredPhotoIndex, hoveredPhotoIndex, mode } = useStore();
  
  // Logic to determine which photo is closest to the camera (for Pinch selection)
  useFrame((state) => {
    if (!groupRef.current || photos.length === 0 || mode === AppMode.FOCUS) return;
    
    const groupRotY = groupRef.current.rotation.y;
    let minDist = Infinity;
    let closestIndex = 0;
    const camPos = state.camera.position;

    photos.forEach((_, i) => {
        // Calculate World Position manually
        const total = photos.length;
        const yNorm = (i / (total || 1));
        const treeY = (yNorm * 11) - 5.5;
        const coneProgress = 1 - yNorm;
        const treeRadius = (coneProgress * 3.5) + 0.5;
        const treeTheta = i * (Math.PI * 2 / Math.max(3, Math.min(total, 5)));

        const lx = Math.cos(treeTheta) * treeRadius;
        const ly = treeY;
        const lz = Math.sin(treeTheta) * treeRadius;

        // Apply simplified rotation (Y only, assuming X/Z are minimal due to new constraints)
        const wx = lx * Math.cos(groupRotY) + lz * Math.sin(groupRotY);
        const wz = -lx * Math.sin(groupRotY) + lz * Math.cos(groupRotY);
        const wy = ly; 

        const dist = Math.sqrt(
            Math.pow(camPos.x - wx, 2) + 
            Math.pow(camPos.y - wy, 2) + 
            Math.pow(camPos.z - wz, 2)
        );

        if (dist < minDist) {
            minDist = dist;
            closestIndex = i;
        }
    });

    if (closestIndex !== hoveredPhotoIndex) {
        setHoveredPhotoIndex(closestIndex);
    }
  });

  return (
    <group>
      {photos.map((photo, i) => (
        <PhotoFrame key={photo.id} url={photo.url} index={i} total={photos.length} />
      ))}
    </group>
  );
};