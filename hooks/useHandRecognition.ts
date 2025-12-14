import { useEffect, useRef } from 'react';
import { FilesetResolver, HandLandmarker, DrawingUtils } from '@mediapipe/tasks-vision';
import { useStore } from '../store';
import { AppMode, HandGesture } from '../types';

export const useHandRecognition = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { setGesture, setMode, setHandRotation, nextPhoto, mode, gesture, setFocusedPhotoIndex, hoveredPhotoIndex } = useStore();
  const lastGestureRef = useRef<HandGesture>(HandGesture.NONE);
  const gestureDebounceTimer = useRef<number>(0);

  useEffect(() => {
    let handLandmarker: HandLandmarker | null = null;
    let animationFrameId: number;

    const setupMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });

        startWebcam();
      } catch (error) {
        console.error("Error initializing MediaPipe:", error);
      }
    };

    const startWebcam = async () => {
      if (!videoRef.current) return;
      
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 640, height: 480 } 
        });
        videoRef.current.srcObject = stream;
        videoRef.current.addEventListener('loadeddata', predictWebcam);
      } catch (err) {
        console.error("Webcam access denied", err);
      }
    };

    const predictWebcam = () => {
      if (!videoRef.current || !handLandmarker) return;

      const startTimeMs = performance.now();
      
      if (videoRef.current.videoWidth > 0) { // Ensure video is ready
         const result = handLandmarker.detectForVideo(videoRef.current, startTimeMs);
         
         if (result.landmarks && result.landmarks.length > 0) {
           const landmarks = result.landmarks[0];
           analyzeGesture(landmarks);
         } else {
           setGesture(HandGesture.NONE);
         }
      }

      animationFrameId = requestAnimationFrame(predictWebcam);
    };

    const analyzeGesture = (landmarks: any[]) => {
      // Finger Tips: 4 (Thumb), 8 (Index), 12 (Middle), 16 (Ring), 20 (Pinky)
      // Wrist: 0
      
      // Calculate distances from wrist to tips
      const wrist = landmarks[0];
      const tips = [4, 8, 12, 16, 20].map(i => landmarks[i]);
      
      // 1. Detect Pinch (Thumb tip close to Index tip)
      const thumbTip = landmarks[4];
      const indexTip = landmarks[8];
      const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
      
      // 2. Detect Fist vs Open Hand
      // Average distance of tips to wrist (normalized somewhat by hand scale, simplified here)
      const avgDistToWrist = tips.reduce((acc, tip) => {
        return acc + Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
      }, 0) / 5;

      // Logic thresholds
      let detected = HandGesture.NONE;

      if (pinchDist < 0.05) {
        detected = HandGesture.PINCH;
      } else if (avgDistToWrist < 0.25) { // Folded
        detected = HandGesture.FIST;
      } else if (avgDistToWrist > 0.4) { // Open
        detected = HandGesture.OPEN_PALM;
      }

      // Debounce and State Logic
      if (detected !== lastGestureRef.current) {
        // Simple debounce could go here, but for direct interaction let's be snappy
        lastGestureRef.current = detected;
        setGesture(detected);

        // --- TRIGGER STATE CHANGES ---
        const currentMode = useStore.getState().mode; // fresh read

        if (detected === HandGesture.FIST) {
          if (currentMode !== AppMode.TREE) setMode(AppMode.TREE);
        } else if (detected === HandGesture.OPEN_PALM) {
          if (currentMode === AppMode.TREE || currentMode === AppMode.FOCUS) {
             setMode(AppMode.SCATTER);
          }
        } else if (detected === HandGesture.PINCH) {
           if (currentMode !== AppMode.FOCUS && useStore.getState().photos.length > 0) {
              // Smart Selection: Pick the photo closest to viewer
              const closest = useStore.getState().hoveredPhotoIndex;
              setFocusedPhotoIndex(closest);
              setMode(AppMode.FOCUS);
           } else if (currentMode === AppMode.FOCUS) {
             // If already in focus, pinch cycles photos (simple throttled trigger)
             const now = Date.now();
             if (now - gestureDebounceTimer.current > 1000) {
                nextPhoto();
                gestureDebounceTimer.current = now;
             }
           }
        }
      }

      // --- ROTATION TRACKING ---
      // Map hand X/Y centroid to rotation values
      const centerX = landmarks[9].x; 
      const centerY = landmarks[9].y;
      
      const rotX = (centerY - 0.5) * 2; 
      const rotY = (centerX - 0.5) * 2; 

      setHandRotation(rotX, rotY);
    };

    setupMediaPipe();

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (handLandmarker) handLandmarker.close();
    };
  }, []);

  return videoRef;
};