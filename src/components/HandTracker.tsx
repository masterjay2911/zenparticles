import React, { useEffect, useRef, useState } from 'react';
import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { HandData } from '../types';

interface HandTrackerProps {
  onHandData: (data: HandData) => void;
}

const HandTracker: React.FC<HandTrackerProps> = ({ onHandData }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [handLandmarker, setHandLandmarker] = useState<HandLandmarker | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraOn, setIsCameraOn] = useState(false);

  const lastTension = useRef(0);

  useEffect(() => {
    const createHandLandmarker = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.9/wasm'
        );
        const newHandLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
        });
        setHandLandmarker(newHandLandmarker);
        console.log('HandLandmarker created');
      } catch (e) {
        console.error('Failed to create HandLandmarker:', e);
        setCameraError('Failed to load model. Please refresh.');
      }
    };
    createHandLandmarker();
  }, []);

  const enableCam = async () => {
    if (!handLandmarker) return;
    setCameraError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.addEventListener('loadeddata', () => {
            setIsCameraOn(true);
            predictWebcam();
        });
      }
    } catch (err) {
      console.error('Error accessing webcam:', err);
      setCameraError('Camera access denied. Please allow camera access and retry.');
    }
  };

  const predictWebcam = () => {
    if (!videoRef.current || !handLandmarker || !isCameraOn && videoRef.current.readyState < 3) {
      requestAnimationFrame(predictWebcam);
      return;
    }

    const video = videoRef.current;
    const startTimeMs = performance.now();
    const results = handLandmarker.detectForVideo(video, startTimeMs);

    let tension = 0.0;
    let clap = false;

    if (results.landmarks && results.landmarks.length > 0) {
      const landmarks = results.landmarks[0];
      const wrist = landmarks[0]; // { x, y, z }
      const fingertips = [landmarks[4], landmarks[8], landmarks[12], landmarks[16], landmarks[20]];
      const palmRefPoint = landmarks[9]; // Middle finger MCP

      const avgFingertipDist = fingertips.reduce((acc, tip) => {
        const dist = Math.sqrt(Math.pow(tip.x - wrist.x, 2) + Math.pow(tip.y - wrist.y, 2) + Math.pow(tip.z - wrist.z, 2));
        return acc + dist;
      }, 0) / fingertips.length;

      const palmSize = Math.sqrt(Math.pow(palmRefPoint.x - wrist.x, 2) + Math.pow(palmRefPoint.y - wrist.y, 2) + Math.pow(palmRefPoint.z - wrist.z, 2));
      
      // A closed fist will have a smaller avgFingertipDist than an open hand.
      // We want tension to be 1.0 for a closed fist, 0.0 for an open hand.
      // So we invert the logic.
      // The values are heuristics and might need tweaking.
      const rawTension = 1.0 - Math.min(1.0, avgFingertipDist / (palmSize * 2.5));
      tension = Math.pow(rawTension, 2); // Use pow to make it more sensitive at the high end

      // Clap detection
      if (lastTension.current < 0.35 && tension > 0.8) {
        clap = true;
      }
      lastTension.current = tension;
    } else {
      // No hand detected, smoothly return to open state
      tension = lastTension.current * 0.9;
    }

    onHandData({ tension, clap });

    requestAnimationFrame(predictWebcam);
  };
  
  useEffect(() => {
    if (handLandmarker) {
      enableCam();
    }
  }, [handLandmarker]);


  return (
    <div className="absolute top-4 right-4 w-48 h-36 rounded-lg overflow-hidden border-2 border-white/20 bg-black z-50">
      <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover transform scaleX-[-1]" />
      {cameraError && (
        <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-center p-2">
          <p className="text-white text-xs mb-2">{cameraError}</p>
          <button
            onClick={enableCam}
            className="px-3 py-1 bg-white/20 text-white rounded hover:bg-white/30 text-xs"
          >
            Retry
          </button>
        </div>
      )}
       {!isCameraOn && !cameraError && (
         <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
            <p className="text-white text-sm animate-pulse">Starting Camera...</p>
         </div>
       )}
    </div>
  );
};

export default HandTracker;
